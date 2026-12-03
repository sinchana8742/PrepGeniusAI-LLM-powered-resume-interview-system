/**
 * APTITUDE PRACTICE: 30 fixed multiple-choice questions (no AI involved).
 *
 * Two questions for each of 15 topics. Every answer and explanation was verified
 * independently (see the project test notes in README). The correct answer is
 * placed at a different position for different questions by a fixed rule, so the
 * order of options is identical on every run.
 */

export interface AptitudeQuestion {
  id: number;
  topic: string;
  question: string;
  options: string[];
  correct_answer: string;
  explanation: string;
}

/** Fixed position of the correct option for question n (cycles through all four slots). */
const POSITIONS = [1, 3, 0, 2];

function q(
  id: number,
  topic: string,
  question: string,
  correct: string,
  wrong: [string, string, string],
  explanation: string
): AptitudeQuestion {
  const options = [...wrong];
  options.splice(POSITIONS[id % 4], 0, correct);
  return { id, topic, question, options, correct_answer: correct, explanation };
}

export const APTITUDE_TOPICS = [
  'Percentages',
  'Profit and Loss',
  'Ratio and Proportion',
  'Averages',
  'Simple Interest',
  'Compound Interest',
  'Time and Work',
  'Time, Speed and Distance',
  'Problems on Ages',
  'Number System',
  'HCF and LCM',
  'Probability',
  'Permutation and Combination',
  'Data Interpretation',
  'Logical / Analytical Reasoning',
] as const;

export const APTITUDE_QUESTIONS: AptitudeQuestion[] = [
  // 1. Percentages
  q(1, 'Percentages', 'A number is increased by 20% and the result is then decreased by 20%. What is the net change?',
    '4% decrease', ['No change', '4% increase', '2% decrease'],
    'Start with 100. After +20% it is 120. A 20% decrease of 120 is 24, giving 96. Net change = 4% decrease.'),
  q(2, 'Percentages', 'In an examination, 40% of the candidates failed. If 360 candidates passed, how many candidates appeared?',
    '600', ['500', '640', '720'],
    '60% of the candidates passed. 60% of T = 360, so T = 360 / 0.6 = 600.'),

  // 2. Profit and Loss
  q(3, 'Profit and Loss', 'An article bought for ₹800 is sold at a profit of 25%. What is the selling price?',
    '₹1,000', ['₹950', '₹1,050', '₹1,100'],
    'Selling price = 800 × 125/100 = ₹1,000.'),
  q(4, 'Profit and Loss', 'The selling price of 12 articles is equal to the cost price of 15 articles. What is the profit percentage?',
    '25%', ['20%', '30%', '33⅓%'],
    'Let the cost price of one article be ₹1. Then 12 × SP = 15, so SP = 1.25 per article. Profit = 25%.'),

  // 3. Ratio and Proportion
  q(5, 'Ratio and Proportion', '₹1,200 is divided among A, B and C in the ratio 2 : 3 : 5. What is B\'s share?',
    '₹360', ['₹240', '₹300', '₹600'],
    'Total parts = 2 + 3 + 5 = 10. B\'s share = 3/10 × 1,200 = ₹360.'),
  q(6, 'Ratio and Proportion', 'If A : B = 3 : 4 and B : C = 6 : 7, what is A : C?',
    '9 : 14', ['3 : 7', '12 : 7', '7 : 9'],
    'Make B equal in both ratios (LCM of 4 and 6 is 12): A : B = 9 : 12 and B : C = 12 : 14. So A : B : C = 9 : 12 : 14 and A : C = 9 : 14.'),

  // 4. Averages
  q(7, 'Averages', 'The average of 5 numbers is 24. If one number is removed, the average of the remaining numbers becomes 22. What is the number that was removed?',
    '32', ['28', '30', '34'],
    'Sum of 5 numbers = 5 × 24 = 120. Sum of remaining 4 = 4 × 22 = 88. Removed number = 120 − 88 = 32.'),
  q(8, 'Averages', 'The average age of 30 students in a class is 14 years. When the teacher\'s age is included, the average increases by 1 year. What is the teacher\'s age?',
    '45 years', ['40 years', '44 years', '46 years'],
    'Total age of students = 30 × 14 = 420. With the teacher: 31 × 15 = 465. Teacher\'s age = 465 − 420 = 45 years.'),

  // 5. Simple Interest
  q(9, 'Simple Interest', 'What is the simple interest on ₹5,000 at 8% per annum for 3 years?',
    '₹1,200', ['₹1,000', '₹1,400', '₹1,500'],
    'SI = P × R × T / 100 = 5,000 × 8 × 3 / 100 = ₹1,200.'),
  q(10, 'Simple Interest', 'A sum of money amounts to ₹1,260 in 2 years and to ₹1,350 in 3 years at simple interest. What is the principal?',
    '₹1,080', ['₹1,000', '₹1,100', '₹1,160'],
    'Interest for one year = 1,350 − 1,260 = ₹90. Interest for 2 years = ₹180. Principal = 1,260 − 180 = ₹1,080.'),

  // 6. Compound Interest
  q(11, 'Compound Interest', 'What is the compound interest on ₹10,000 at 10% per annum for 2 years, compounded annually?',
    '₹2,100', ['₹2,000', '₹2,200', '₹2,310'],
    'Amount = 10,000 × (1.1)² = ₹12,100. Compound interest = 12,100 − 10,000 = ₹2,100.'),
  q(12, 'Compound Interest', 'What is the difference between the compound interest and the simple interest on ₹5,000 at 10% per annum for 2 years?',
    '₹50', ['₹25', '₹75', '₹100'],
    'For 2 years, CI − SI = P × (R/100)² = 5,000 × (0.1)² = ₹50.'),

  // 7. Time and Work
  q(13, 'Time and Work', 'A can complete a job in 12 days and B can complete it in 18 days. Working together, in how many days will they complete it?',
    '7.2 days', ['6 days', '7.5 days', '15 days'],
    'Work per day together = 1/12 + 1/18 = 3/36 + 2/36 = 5/36. Time = 36/5 = 7.2 days.'),
  q(14, 'Time and Work', 'A and B together can finish a work in 10 days. A alone can finish it in 15 days. In how many days can B alone finish it?',
    '30 days', ['20 days', '25 days', '35 days'],
    'B\'s work per day = 1/10 − 1/15 = 3/30 − 2/30 = 1/30. So B alone takes 30 days.'),

  // 8. Time, Speed and Distance
  q(15, 'Time, Speed and Distance', 'A train 150 m long passes a pole in 15 seconds. What is its speed in km/h?',
    '36 km/h', ['30 km/h', '40 km/h', '54 km/h'],
    'Speed = 150 m / 15 s = 10 m/s. In km/h: 10 × 18/5 = 36 km/h.'),
  q(16, 'Time, Speed and Distance', 'A person travels 60 km at 30 km/h and returns the same 60 km at 20 km/h. What is the average speed for the whole journey?',
    '24 km/h', ['22.5 km/h', '25 km/h', '26 km/h'],
    'Time going = 60/30 = 2 h; time returning = 60/20 = 3 h. Total distance 120 km in 5 h, so average speed = 24 km/h. (It is not the simple average of the two speeds.)'),

  // 9. Problems on Ages
  q(17, 'Problems on Ages', 'A father is 3 times as old as his son. After 12 years he will be twice as old as his son. What is the son\'s present age?',
    '12 years', ['10 years', '14 years', '16 years'],
    'Let the son be S and the father 3S. After 12 years: 3S + 12 = 2(S + 12), so S = 12.'),
  q(18, 'Problems on Ages', 'The ages of A and B are in the ratio 4 : 5. After 5 years the ratio becomes 5 : 6. What is A\'s present age?',
    '20 years', ['16 years', '24 years', '25 years'],
    'Let the ages be 4k and 5k. (4k + 5)/(5k + 5) = 5/6, so 24k + 30 = 25k + 25, giving k = 5. A = 4 × 5 = 20 years.'),

  // 10. Number System
  q(19, 'Number System', 'What is the remainder when 2¹⁰ is divided by 7?',
    '2', ['1', '3', '4'],
    '2³ = 8 leaves remainder 1 when divided by 7. So 2¹⁰ = (2³)³ × 2 leaves the same remainder as 1 × 2 = 2.'),
  q(20, 'Number System', 'How many prime numbers are there between 1 and 30?',
    '10', ['8', '9', '11'],
    'The primes up to 30 are 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, which is 10 primes.'),

  // 11. HCF and LCM
  q(21, 'HCF and LCM', 'What is the HCF of 48 and 72?',
    '24', ['12', '16', '36'],
    '48 = 2⁴ × 3 and 72 = 2³ × 3². HCF = 2³ × 3 = 24.'),
  q(22, 'HCF and LCM', 'The product of two numbers is 2,160 and their HCF is 12. What is their LCM?',
    '180', ['144', '216', '240'],
    'For two numbers, product = HCF × LCM. So LCM = 2,160 / 12 = 180.'),

  // 12. Probability
  q(23, 'Probability', 'Two fair dice are thrown together. What is the probability that the sum of the numbers is 8?',
    '5/36', ['1/6', '1/9', '7/36'],
    'Favourable outcomes: (2,6), (3,5), (4,4), (5,3), (6,2) = 5 out of 36 equally likely outcomes.'),
  q(24, 'Probability', 'A bag contains 4 red, 5 blue and 6 green balls. One ball is drawn at random. What is the probability that it is NOT blue?',
    '2/3', ['1/3', '3/5', '4/15'],
    'Not blue = 4 + 6 = 10 balls out of 15. Probability = 10/15 = 2/3.'),

  // 13. Permutation and Combination
  q(25, 'Permutation and Combination', 'In how many distinct ways can the letters of the word LEVEL be arranged?',
    '30', ['15', '60', '120'],
    'LEVEL has 5 letters with L repeated twice and E repeated twice. Arrangements = 5! / (2! × 2!) = 120 / 4 = 30.'),
  q(26, 'Permutation and Combination', 'In how many ways can a committee of 3 people be chosen from 6 people?',
    '20', ['15', '30', '120'],
    'Order does not matter, so use combinations: C(6,3) = 6! / (3! × 3!) = 20.'),

  // 14. Data Interpretation
  q(27, 'Data Interpretation', 'Units sold by a shop: January 120, February 150, March 180, April 210. What is the percentage increase in sales from January to April?',
    '75%', ['60%', '70%', '90%'],
    'Increase = 210 − 120 = 90. Percentage increase = 90/120 × 100 = 75%.'),
  q(28, 'Data Interpretation', 'Revenue of a company (₹ lakh): 2021 – 40, 2022 – 50, 2023 – 45, 2024 – 60. What is the average annual revenue over these four years?',
    '₹48.75 lakh', ['₹45 lakh', '₹49.5 lakh', '₹50 lakh'],
    'Total = 40 + 50 + 45 + 60 = 195. Average = 195 / 4 = ₹48.75 lakh.'),

  // 15. Logical / Analytical Reasoning
  q(29, 'Logical / Analytical Reasoning', 'Find the next number in the series: 2, 6, 12, 20, 30, ?',
    '42', ['40', '44', '48'],
    'The differences are 4, 6, 8, 10, so the next difference is 12. Next term = 30 + 12 = 42. (The terms are n × (n + 1).)'),
  q(30, 'Logical / Analytical Reasoning', 'In a certain code, CAT is written as DBU. How is DOG written in that code?',
    'EPH', ['EPG', 'DPH', 'FPI'],
    'Each letter is replaced by the next letter of the alphabet: C→D, A→B, T→U. So D→E, O→P, G→H, giving EPH.'),
];

export const APTITUDE_TOTAL = APTITUDE_QUESTIONS.length;
