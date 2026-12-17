/* Physio Desk demo data. ALL SAMPLE: invented clinic, patients, phone numbers and sessions. */
window.PD = {
 clinic: "Sample Physio Clinic",
 doctor: "Dr. Anjali",
 address: "12 Sample Road, Your City",
 hours: [10, 11, 12, 16, 17, 18, 19], /* hourly slots; closed Sunday */
 remindMin: 90, /* reminder goes this many minutes before */
 feedbackMin: 120, /* feedback asked this many minutes after the start */
 tx: ["Hot pack", "Cold pack", "Ultrasound", "IFT", "TENS", "Laser", "Traction", "Manual therapy", "Dry needling", "Exercise therapy", "Stretching", "Taping", "Gait training"],
 /* name, age, phone, complaint, fee per session, sessions [daysAgo, treatments, note, charged, paid] */
 patients: [
  ["Meena Shah", 54, "9810000001", "Knee pain (right)", 600, [
   [21, ["Hot pack", "IFT", "Exercise therapy"], "Pain 7/10. Started thigh strengthening.", 600, 600],
   [18, ["IFT", "Exercise therapy"], "Pain 6/10. Stairs still hard.", 600, 600],
   [14, ["Ultrasound", "Exercise therapy"], "Pain 5/10. Added step-ups.", 600, 600],
   [10, ["Ultrasound", "Manual therapy", "Exercise therapy"], "Knee bend improved to 110 degrees.", 600, 500],
   [7, ["IFT", "Exercise therapy"], "Walks 15 minutes without pain. Continue.", 600, 600],
   [3, ["Ultrasound", "Exercise therapy", "Taping"], "Taping for the market walk. Pain 3/10.", 600, 600]]],
  ["Rajesh Patel", 41, "9810000002", "Lower back pain", 700, [
   [20, ["Hot pack", "TENS", "Stretching"], "Desk job. Pain 8/10.", 700, 700],
   [17, ["Hot pack", "TENS", "Exercise therapy"], "Pain 7/10. Taught pelvic tilt.", 700, 700],
   [13, ["TENS", "Manual therapy", "Exercise therapy"], "Core exercises started.", 700, 700],
   [9, ["Traction", "Exercise therapy"], "Pain 4/10. Sleeps better.", 700, 700],
   [5, ["Traction", "Exercise therapy"], "Advised chair height change at work.", 700, 400]]],
  ["Kavita Desai", 62, "9810000003", "Frozen shoulder (left)", 650, [
   [30, ["Hot pack", "Ultrasound", "Stretching"], "Cannot raise arm above shoulder.", 650, 650],
   [25, ["Hot pack", "Ultrasound", "Manual therapy"], "Gentle mobilisation. Pendulum exercise.", 650, 650],
   [21, ["Ultrasound", "Manual therapy", "Exercise therapy"], "Can reach 100 degrees.", 650, 650],
   [14, ["Laser", "Manual therapy", "Exercise therapy"], "Pain at night reduced.", 650, 650],
   [9, ["Laser", "Manual therapy", "Exercise therapy"], "Combs hair with left hand now.", 650, 650],
   [4, ["Laser", "Stretching", "Exercise therapy"], "Reach 140 degrees. Wall climbing at home.", 650, 650]]],
  ["Harsh Mehta", 29, "9810000004", "Ankle sprain (cricket)", 600, [
   [12, ["Cold pack", "Taping"], "Grade 2 sprain. Rest and ice.", 600, 600],
   [8, ["Ultrasound", "Taping", "Gait training"], "Swelling down. Walking with support.", 600, 600],
   [4, ["Ultrasound", "Exercise therapy", "Gait training"], "Balance board started. No running yet.", 600, 600]]],
  ["Dinesh Trivedi", 67, "9810000005", "Neck pain (cervical spondylosis)", 600, [
   [26, ["Hot pack", "TENS", "Stretching"], "Tingling in right hand.", 600, 600],
   [19, ["Hot pack", "Traction", "Stretching"], "Tingling less. Pillow advice given.", 600, 600],
   [12, ["Traction", "Exercise therapy"], "Neck exercises taught.", 600, 600]]],
  ["Pooja Nair", 35, "9810000006", "Back pain after delivery", 700, [
   [15, ["Hot pack", "Exercise therapy"], "Core and pelvic floor basics.", 700, 700],
   [10, ["TENS", "Exercise therapy"], "Pain 4/10. Posture while feeding.", 700, 700],
   [6, ["Exercise therapy", "Stretching"], "Pain 2/10. Advanced core work.", 700, 700]]],
  ["Sanjay Kapoor", 48, "9810000007", "Sciatica (left leg)", 800, [
   [22, ["Hot pack", "TENS", "Traction"], "Pain down the left leg. Slump test positive.", 800, 800],
   [16, ["Traction", "Manual therapy", "Exercise therapy"], "Leg pain reduced. Nerve glides taught.", 800, 800],
   [11, ["Traction", "Exercise therapy"], "Can sit 30 minutes now.", 800, 600]]],
  ["Anita Joshi", 58, "9810000008", "Knee replacement rehab", 900, [
   [28, ["Cold pack", "Exercise therapy", "Gait training"], "Week 2 after surgery. Bend 70 degrees.", 900, 900],
   [24, ["Cold pack", "Exercise therapy", "Gait training"], "Bend 80 degrees. Walker.", 900, 900],
   [19, ["Cold pack", "Manual therapy", "Exercise therapy"], "Bend 90 degrees. Stick only.", 900, 900],
   [13, ["Exercise therapy", "Gait training"], "Bend 105 degrees. Walks without stick indoors.", 900, 900],
   [6, ["Exercise therapy", "Gait training", "Stretching"], "Bend 115 degrees. Stairs with rail.", 900, 900]]],
  ["Yash Parekh", 19, "9810000009", "Tennis elbow (right)", 600, [
   [9, ["Ultrasound", "Taping", "Stretching"], "Pain on gripping. Reduce gym load.", 600, 600],
   [2, ["Laser", "Manual therapy", "Exercise therapy"], "Pain 3/10. Wrist extensor strengthening.", 600, 600]]],
  ["Farida Sheikh", 44, "9810000010", "Neck and shoulder pain", 650, [
   [40, ["Hot pack", "TENS", "Stretching"], "Long hours on the sewing machine.", 650, 650],
   [34, ["Hot pack", "Manual therapy", "Stretching"], "Pain 5/10. Posture breaks advised.", 650, 650]]],
  ["Bhavin Modi", 52, "9810000011", "Wrist after fracture", 600, [
   [17, ["Hot pack", "Exercise therapy"], "Cast removed last week. Stiff wrist.", 600, 600],
   [11, ["Ultrasound", "Exercise therapy"], "Grip improving.", 600, 600],
   [5, ["Ultrasound", "Manual therapy", "Exercise therapy"], "Can turn palm up fully.", 600, 600]]],
  ["Leena George", 31, "9810000012", "Heel pain (plantar fasciitis)", 600, [
   [14, ["Ultrasound", "Stretching", "Taping"], "Morning heel pain. Calf stretch taught.", 600, 600],
   [7, ["Laser", "Stretching", "Taping"], "Pain 4/10. Advised soft footwear.", 600, 600]]]
 ],
 /* today / tomorrow bookings: day offset, hour, patient index, status */
 bookings: [
  [0, 10, 0, "came"],
  [0, 12, 1, "booked"],
  [0, 16, 2, "booked"],
  [0, 17, 3, "booked"],
  [1, 11, 4, "booked"],
  [1, 17, 5, "booked"]
 ],
 feedback: [
  ["Anita Joshi", 5, "Very patient with me. I can climb stairs again.", -6],
  ["Kavita Desai", 5, "The shoulder is so much better.", -4],
  ["Harsh Mehta", 4, "Good treatment. Waited 10 minutes.", -4],
  ["Pooja Nair", 5, "Clear exercises and easy to follow.", -6],
  ["Sanjay Kapoor", 4, "Leg pain much less.", -11]
 ]
};
