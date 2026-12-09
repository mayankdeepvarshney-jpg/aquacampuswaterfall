/**
 * Sample Seed Data — Water Conservation Awareness Portal
 *
 * Entities:
 * - users(id, name, role, hostel)          // role: 'student' | 'volunteer'
 * - tips(id, title, action, source, liters_per_day)
 * - quiz_questions(id, question, options, correct_index, explanation)
 * - quiz_answers(user_id, question_id, choice)
 * - pledges(user_id, tip_id, start_date, completed)
 * - leaks(id, reporter_id, location, description, status, confirmations)
 * - alerts(id, title, message, type, author_name, created_at)
 *
 * -------------------------------------------------------------------------
 * Optional SQLite Setup (Commented Out — No External DB Required by Default):
 *
 *   npm install better-sqlite3
 *
 *   const Database = require('better-sqlite3');
 *   const db = new Database('water_portal.db');
 *   db.exec(`
 *     CREATE TABLE IF NOT EXISTS users (
 *       id INTEGER PRIMARY KEY AUTOINCREMENT,
 *       name TEXT NOT NULL,
 *       role TEXT NOT NULL CHECK (role IN ('student', 'volunteer')),
 *       hostel TEXT DEFAULT 'Hostel A'
 *     );
 *     CREATE TABLE IF NOT EXISTS tips (
 *       id INTEGER PRIMARY KEY AUTOINCREMENT,
 *       title TEXT NOT NULL,
 *       action TEXT NOT NULL,
 *       source TEXT NOT NULL,
 *       liters_per_day INTEGER DEFAULT 15
 *     );
 *     CREATE TABLE IF NOT EXISTS quiz_questions (
 *       id INTEGER PRIMARY KEY AUTOINCREMENT,
 *       question TEXT NOT NULL,
 *       options TEXT NOT NULL,
 *       correct_index INTEGER NOT NULL,
 *       explanation TEXT NOT NULL
 *     );
 *     CREATE TABLE IF NOT EXISTS quiz_answers (
 *       user_id INTEGER NOT NULL,
 *       question_id INTEGER NOT NULL,
 *       choice INTEGER NOT NULL,
 *       PRIMARY KEY (user_id, question_id)
 *     );
 *     CREATE TABLE IF NOT EXISTS pledges (
 *       user_id INTEGER NOT NULL,
 *       tip_id INTEGER NOT NULL,
 *       start_date TEXT NOT NULL,
 *       completed INTEGER NOT NULL DEFAULT 0,
 *       PRIMARY KEY (user_id, tip_id)
 *     );
 *     CREATE TABLE IF NOT EXISTS leaks (
 *       id INTEGER PRIMARY KEY AUTOINCREMENT,
 *       reporter_id INTEGER NOT NULL,
 *       location TEXT NOT NULL,
 *       description TEXT NOT NULL,
 *       status TEXT NOT NULL CHECK (status IN ('Reported', 'In Progress', 'Fixed')),
 *       confirmations TEXT DEFAULT '[]'
 *     );
 *     CREATE TABLE IF NOT EXISTS alerts (
 *       id INTEGER PRIMARY KEY AUTOINCREMENT,
 *       title TEXT NOT NULL,
 *       message TEXT NOT NULL,
 *       type TEXT NOT NULL,
 *       author_name TEXT NOT NULL,
 *       created_at TEXT NOT NULL
 *     );
 *   `);
 * -------------------------------------------------------------------------
 */

const users = [
  { id: 1, name: 'Aarav Sharma', role: 'student', hostel: 'Hostel B' },
  { id: 2, name: 'Rohan Kulkarni', role: 'student', hostel: 'Hostel C' },
  { id: 3, name: 'Meera Nair', role: 'volunteer', hostel: 'Hostel A' }
];

const tips = [
  {
    id: 1,
    title: 'Turn Off Tap While Brushing',
    action: 'Close the washbasin tap while brushing or applying face wash; a running tap wastes up to 6 liters per minute.',
    source: 'CPCB',
    liters_per_day: 12
  },
  {
    id: 2,
    title: 'Use a Bucket Instead of a Long Shower',
    action: 'Switch from a 10-minute shower to a 15-liter bucket bath to save 60–80 liters of water every day in the hostel.',
    source: 'Jal Shakti Abhiyan',
    liters_per_day: 65
  },
  {
    id: 3,
    title: 'Report Dripping Taps Immediately',
    action: 'Log any dripping hostel tap on the portal within 24 hours; one drop per second wastes nearly 11,000 liters a year.',
    source: 'UN-Water',
    liters_per_day: 30
  },
  {
    id: 4,
    title: 'Run Hostel Washing Machines on Full Loads',
    action: 'Wait until you have a full laundry load or share a machine cycle with a roommate instead of running half-empty washes.',
    source: 'UNEP',
    liters_per_day: 25
  },
  {
    id: 5,
    title: 'Reuse RO Reject Water for Cleaning',
    action: 'Collect reject water from hostel water coolers and RO units in marked cans for mopping corridors and flushing.',
    source: 'Centre for Science and Environment (CSE)',
    liters_per_day: 40
  },
  {
    id: 6,
    title: 'Check Flush Tank Float Valves',
    action: 'Listen for continuous hissing in hostel washrooms—a silent toilet flush leak can waste over 200 liters daily.',
    source: 'Central Ground Water Board (CGWB)',
    liters_per_day: 120
  },
  {
    id: 7,
    title: 'Use Dual-Flush Buttons Correctly',
    action: 'Press the half-flush (3L) button for liquid waste and reserve the full-flush (6L) button only when needed.',
    source: 'Bureau of Water Use Efficiency',
    liters_per_day: 12
  },
  {
    id: 8,
    title: 'Fill Bottles Only With What You Drink',
    action: 'Refill your reusable bottle at the water cooler instead of pouring half-finished glasses down the mess drain.',
    source: 'Jal Shakti Abhiyan',
    liters_per_day: 6
  },
  {
    id: 9,
    title: 'Scrape Plates Before Rinsing in the Mess',
    action: 'Wipe food scraps into the compost bin before placing trays at the wash station so dishwashers need less rinse water.',
    source: 'National Institute of Urban Affairs (NIUA)',
    liters_per_day: 15
  },
  {
    id: 10,
    title: 'Soak Utensils Instead of Running Tap Water',
    action: 'Soak greasy tiffins and mugs in a small tub of soapy water for 10 minutes instead of rinsing continuously under the tap.',
    source: 'UN-Water',
    liters_per_day: 18
  },
  {
    id: 11,
    title: 'Water Hostel Planters Early Morning or Dusk',
    action: 'Water balcony pots and hostel garden beds before 8 AM or after 6 PM to cut evaporation loss by up to 40%.',
    source: 'ICAR',
    liters_per_day: 10
  },
  {
    id: 12,
    title: 'Use Leftover Drinking Water for Plants',
    action: 'Pour leftover water from flasks and bottles into corridor planters instead of emptying them into the sink.',
    source: 'CPCB',
    liters_per_day: 5
  },
  {
    id: 13,
    title: 'Install or Request Low-Flow Aerators',
    action: 'Ask hostel maintenance to fit inexpensive faucet aerators in washrooms—they reduce flow by 40% without losing pressure.',
    source: 'TERI',
    liters_per_day: 20
  },
  {
    id: 14,
    title: 'Take 4-Minute Timer Showers',
    action: 'When using showers, keep a 4-minute timer and turn off the valve while soaping up.',
    source: 'EPA WaterSense',
    liters_per_day: 45
  },
  {
    id: 15,
    title: 'Never Use Toilet Bowls as Trash Bins',
    action: 'Avoid flushing tissues, wrappers, or cotton swabs—every unnecessary flush wastes 6 liters and clogs hostel pipes.',
    source: 'WHO WASH Guidelines',
    liters_per_day: 12
  },
  {
    id: 16,
    title: 'Close Tap While Lathering Soap',
    action: 'Wet hands briefly, close the tap while lathering soap for 20 seconds, then open only to rinse clean.',
    source: 'WHO & UNICEF WASH',
    liters_per_day: 8
  },
  {
    id: 17,
    title: 'Spot Overflowing Overhead Tanks Early',
    action: 'Alert the hostel warden or volunteer team immediately whenever terrace overhead tanks overflow onto the roof.',
    source: 'Jal Jeevan Mission',
    liters_per_day: 150
  },
  {
    id: 18,
    title: 'Wash Bicycles With a Bucket and Cloth',
    action: 'Clean campus bicycles using one bucket of water and a sponge rather than an open hose pipe.',
    source: 'Campus Sustainability Cell',
    liters_per_day: 25
  },
  {
    id: 19,
    title: 'Reuse Unsalted Boiled Cooking Water',
    action: 'Let unsalted cooking water cool in hostel pantry kitchens and use it to water nearby shrubs.',
    source: 'UNEP',
    liters_per_day: 6
  },
  {
    id: 20,
    title: 'Run a Weekly Hostel Wing Leak Check',
    action: 'Pair up with a floor-mate for a 2-minute weekly check of washroom taps, pipes, and flush cisterns.',
    source: 'Jal Shakti Abhiyan',
    liters_per_day: 35
  }
];

const quiz_questions = [
  {
    id: 1,
    question: 'Roughly how much water does a standard washbasin tap waste if left running for 2 minutes while brushing?',
    options: ['About 1–2 liters', 'About 10–12 liters', 'About 35–40 liters', 'Less than 500 ml'],
    correct_index: 1,
    explanation: 'A standard tap flows at around 5–6 liters per minute, so 2 minutes of brushing with it open wastes 10–12 liters.'
  },
  {
    id: 2,
    question: 'Compared to a 10-minute shower, switching to a 15-liter bucket bath typically saves:',
    options: ['5 liters per bath', '60–80 liters per bath', 'No water at all', '200 liters per bath'],
    correct_index: 1,
    explanation: 'A 10-minute shower uses roughly 80–100 liters, whereas a bucket bath uses 15–20 liters.'
  },
  {
    id: 3,
    question: 'What can hostel volunteers do with RO water cooler reject water?',
    options: [
      'Use it for drinking tea',
      'Collect it for mopping corridors and flushing',
      'Pour it directly into drinking tanks',
      'Boil it for mess soup'
    ],
    correct_index: 1,
    explanation: 'RO reject water has higher TDS so it should not be drunk, but it works well for mopping, gardening, and flushing.'
  },
  {
    id: 4,
    question: 'A single dripping tap losing 1 drop per second wastes approximately how much water in a year?',
    options: ['300 liters', '1,200 liters', '11,000 liters', '50 liters'],
    correct_index: 2,
    explanation: 'Even a slow 1-drop-per-second drip adds up to roughly 30 liters a day, or nearly 11,000 liters a year.'
  },
  {
    id: 5,
    question: 'What is the best time of day to water campus garden beds and hostel plants?',
    options: ['Noon (12 PM – 2 PM)', 'Early morning or after dusk', '3 PM on sunny days', 'Midnight with floodlights'],
    correct_index: 1,
    explanation: 'Cooler morning and evening hours drastically reduce evaporation so more moisture reaches the plant roots.'
  },
  {
    id: 6,
    question: 'How do faucet aerators save water in hostel washrooms?',
    options: [
      'They heat the water automatically',
      'They mix air into the stream to cut flow while keeping pressure',
      'They turn water off after 1 second',
      'They filter rainwater on the roof'
    ],
    correct_index: 1,
    explanation: 'Aerators introduce air into the water stream, reducing volume by ~40% while maintaining a steady rinse.'
  },
  {
    id: 7,
    question: 'Which laundry habit saves the most water in a hostel laundry room?',
    options: [
      'Running two small washes daily',
      'Combining clothes for a full load',
      'Using extra detergent on half loads',
      'Running an extra rinse cycle every time'
    ],
    correct_index: 1,
    explanation: 'Washing machines use nearly the same water per cycle regardless of load size, so full loads maximize efficiency.'
  },
  {
    id: 8,
    question: 'A continuous faint hissing sound inside a hostel flush tank usually indicates:',
    options: [
      'Normal air cooling',
      'A leaking flapper or float valve',
      'High water purity',
      'Low TDS levels'
    ],
    correct_index: 1,
    explanation: 'A faulty float valve or worn flapper lets water leak continuously into the bowl, wasting hundreds of liters daily.'
  },
  {
    id: 9,
    question: 'In the hostel mess, what reduces dishwashing water consumption most before plates hit the sink?',
    options: [
      'Stacking plates upside down',
      'Scraping leftover food scraps into the bin first',
      'Spraying every tray with a high-pressure hose',
      'Leaving trays overnight without soaking'
    ],
    correct_index: 1,
    explanation: 'Dry-scraping food waste keeps grease and solids out of wash water and avoids repeated rinsing.'
  },
  {
    id: 10,
    question: 'When you spot an overflowing overhead tank or burst pipe on campus, what is the fastest impact action?',
    options: [
      'Wait until the weekend inspection',
      'Report exact location and issue on the portal / alert maintenance immediately',
      'Ignore it if it is outside your hostel',
      'Put a bucket underneath and leave it'
    ],
    correct_index: 1,
    explanation: 'Prompt, location-specific reporting lets campus maintenance shut the isolation valve and repair the line before thousands of liters are lost.'
  }
];

const quiz_answers = [
  { user_id: 1, question_id: 1, choice: 1 },
  { user_id: 1, question_id: 2, choice: 1 },
  { user_id: 1, question_id: 3, choice: 0 },
  { user_id: 2, question_id: 1, choice: 1 },
  { user_id: 2, question_id: 4, choice: 0 }
];

const pledges = [
  { user_id: 1, tip_id: 1, start_date: '2026-11-28', completed: true },
  { user_id: 1, tip_id: 2, start_date: '2026-12-02', completed: false },
  { user_id: 2, tip_id: 4, start_date: '2026-12-04', completed: false },
  { user_id: 2, tip_id: 8, start_date: '2026-11-25', completed: true },
  { user_id: 3, tip_id: 3, start_date: '2026-11-20', completed: true },
  { user_id: 3, tip_id: 5, start_date: '2026-12-01', completed: false }
];

const leaks = [
  {
    id: 1,
    reporter_id: 1,
    location: 'Hostel B, 2nd floor washroom',
    description: 'Cold water push-tap stays stuck open for 20 seconds after release, wasting steady stream.',
    status: 'In Progress',
    confirmations: [1, 2],
    lat: 28.5459,
    lng: 77.1918
  },
  {
    id: 2,
    reporter_id: 2,
    location: 'Academic Block C, ground floor water cooler',
    description: 'Drain pipe behind the RO cooler is cracked and pooling water across the corridor.',
    status: 'Reported',
    confirmations: [2],
    lat: 28.5446,
    lng: 77.1932
  },
  {
    id: 3,
    reporter_id: 1,
    location: 'Central Mess handwash area',
    description: 'Left-most brass tap drips continuously even when turned tightly shut.',
    status: 'Fixed',
    confirmations: [1, 2, 3],
    lat: 28.5453,
    lng: 77.1925
  },
  {
    id: 4,
    reporter_id: 3,
    location: 'Hostel A, terrace overhead tank',
    description: 'Overflow pipe pouring water continuously onto the east stairwell roof every morning.',
    status: 'Reported',
    confirmations: [1, 2, 3],
    lat: 28.5464,
    lng: 77.1911
  },
  {
    id: 5,
    reporter_id: 2,
    location: 'Sports Complex changing room',
    description: 'Flush tank #2 makes continuous hissing sound and water keeps trickling into the bowl.',
    status: 'In Progress',
    confirmations: [2],
    lat: 28.5438,
    lng: 77.1941
  }
];

const alerts = [
  {
    id: 1,
    title: 'Hostel B Tap Repair Window (3:00 PM – 4:00 PM)',
    message: 'Plumbing team is replacing Wing 2 washbasin push-taps today. Please store drinking water beforehand.',
    type: 'maintenance',
    author_name: 'Meera Nair',
    created_at: '2026-12-09'
  },
  {
    id: 2,
    title: 'RO Reject Reuse Drive — This Sunday 9 AM',
    message: 'Volunteers are placing marked 20L cans near Hostel A & B water coolers for corridor mopping.',
    type: 'drive',
    author_name: 'Meera Nair',
    created_at: '2026-12-08'
  }
];

module.exports = {
  users,
  tips,
  quiz_questions,
  quiz_answers,
  pledges,
  leaks,
  alerts
};
