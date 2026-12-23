// The shared book: one row per record, so two phones saving at once do not overwrite each other.
// The owner link carries OWNER_KEY. Without it, a caller cannot change rules or read real phone numbers.
const { neon } = require('@neondatabase/serverless');
const crypto = require('crypto');

const MEMBER_WRITES = ['members', 'ledger', 'claims', 'vouchers', 'snoozes', 'holds', 'orders', 'audit'];
let ready;

function isOwner(req) {
  const key = process.env.OWNER_KEY || '', given = String(req.headers['x-owner-key'] || '');
  return !!key && given.length === key.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key));
}
// Made-up numbers start with 00000 and stay visible. Real ones are only for the owner.
const hide = p => !p || p.startsWith('00000') ? p : '******' + p.slice(-4);

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return res.status(503).json({ error: 'No database connected.' });
  const sql = neon(url), owner = isOwner(req);
  try {
    ready = ready || sql`create sequence if not exists mc_seq`.then(() => sql`create table if not exists mc_rows (
      tbl text not null, id text not null, data jsonb not null, seq bigint not null default nextval('mc_seq'), primary key (tbl, id))`);
    await ready;
    if (req.method === 'GET') {
      // Look back a little, so a save that finished late is not missed.
      const since = Math.max(0, (+req.query.since || 0) - 50);
      const rows = await sql`select tbl, data, seq from mc_rows where seq > ${since} order by seq limit 4000`;
      return res.status(200).json({
        owner, more: rows.length === 4000, seq: rows.reduce((n, r) => Math.max(n, +r.seq), +req.query.since || 0),
        rows: rows.filter(r => owner || r.tbl !== 'audit')
          .map(r => [r.tbl, !owner && r.tbl === 'members' ? { ...r.data, phone: hide(r.data.phone) } : r.data])
      });
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const rows = (Array.isArray(body.rows) ? body.rows : []).filter(r => Array.isArray(r) && /^[a-z]{3,12}$/.test(r[0]) && r[1] && typeof r[1].id === 'string')
        .map(([tbl, data]) => ({ tbl, id: data.id, data }));
      if (!rows.length || rows.length > 5000) return res.status(400).json({ error: 'Nothing to save.' });
      const json = JSON.stringify(rows);
      if (body.seed) {
        // The first visitor fills an empty book. After that this does nothing.
        await sql.transaction([sql`select pg_advisory_xact_lock(77)`, sql`insert into mc_rows (tbl, id, data)
          select x.tbl, x.id, x.data from jsonb_to_recordset(${json}::jsonb) as x(tbl text, id text, data jsonb)
          where not exists (select 1 from mc_rows) on conflict do nothing`]);
      } else {
        if (!owner && !rows.every(r => MEMBER_WRITES.includes(r.tbl))) return res.status(403).json({ error: 'Owner link needed.' });
        // Point entries are never edited. A member's phone never replaces a stored number with a hidden one.
        await sql`insert into mc_rows (tbl, id, data)
          select x.tbl, x.id, x.data from jsonb_to_recordset(${json}::jsonb) as x(tbl text, id text, data jsonb)
          on conflict (tbl, id) do update set seq = nextval('mc_seq'), data =
            case when mc_rows.tbl = 'members' and ${!owner} then excluded.data || jsonb_build_object('phone', mc_rows.data->'phone') else excluded.data end
          where mc_rows.tbl <> 'ledger'`;
      }
      return res.status(200).json({ ok: true });
    }
    return res.status(405).end();
  } catch (e) {
    ready = null;
    console.error(e);
    return res.status(500).json({ error: 'The database did not answer.' });
  }
};
