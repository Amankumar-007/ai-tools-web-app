import type { ToolGuide } from './guides';

/** Calculators and everyday utilities. Worked examples are the tools' own results for the inputs shown. */
export const GUIDES_CALC: Record<string, ToolGuide> = {
  'emi-calculator': {
    heading: 'How to calculate your loan EMI, and how prepayment saves interest',
    see: ['sip-calculator', 'percentage-calculator', 'gst-calculator', 'age-date-calculator'],
    sections: [
      {
        title: 'The EMI formula',
        paragraphs: [
          'An EMI (equated monthly instalment) is a fixed amount you pay every month until the loan is cleared. It is worked out from three things: the loan amount P, the monthly interest rate r (the yearly rate divided by 12 and by 100), and the number of months n.',
          'EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1). The same formula applies to a home loan, a car loan and a personal loan; only the amount, rate and tenure change.',
        ],
      },
      {
        title: 'Worked example: ₹10 lakh at 8.5% for 20 years',
        paragraphs: [
          'Enter a loan amount of ₹10,00,000, a rate of 8.5% a year and a tenure of 20 years (240 months). The calculator shows an EMI of ₹8,678. Over the full tenure you pay ₹20,82,776 in total, of which ₹10,82,776 is interest, a little more than the amount you borrowed.',
          'The first EMI is mostly interest (about ₹7,083) and only about ₹1,595 reduces the loan. That is why the schedule tab matters: the principal share grows slowly at first, so early prepayments save the most.',
        ],
      },
      {
        title: 'What a small extra payment does',
        paragraphs: [
          'Type ₹2,000 in "Extra payment every month" for the same loan. The loan then finishes in 155 months instead of 240, which is 85 months (7 years and 1 month) sooner, and you save about ₹4,35,744 in interest. Try a smaller or larger extra amount to find what suits your budget.',
          'A shorter tenure raises the EMI but cuts the interest sharply. Compare tenures before you sign, and check with your lender whether prepayment charges apply to your loan type.',
        ],
        list: ['Use the share link to send a scenario to a co-applicant.', 'Rates on floating loans change; re-run the numbers when your rate is reset.', 'The tool calculates the EMI only. Processing fees and insurance, if any, are extra.'],
      },
    ],
  },

  'sip-calculator': {
    heading: 'SIP, step-up SIP and lump sum: how your investment can grow',
    see: ['emi-calculator', 'percentage-calculator', 'age-date-calculator', 'gst-calculator'],
    sections: [
      {
        title: 'How the projection works',
        paragraphs: [
          'A SIP (systematic investment plan) puts a fixed amount into a fund every month. The calculator assumes a steady yearly return, applied month by month, and adds each instalment at the start of its month. A lump sum is a single amount that compounds once a year for the years you choose.',
          'Real returns are not steady: markets rise and fall. Treat the result as an illustration of compounding, not a forecast or a promise.',
        ],
      },
      {
        title: 'Worked example: ₹5,000 a month for 15 years at 12%',
        paragraphs: [
          'You invest ₹9,00,000 over 15 years (₹5,000 × 180 months). At an assumed 12% a year the projected value is ₹25,22,880, so ₹16,22,880 of it is growth.',
          'Add an expected inflation of 6% and the tool also shows what that final amount is worth in today\'s money: about ₹10,52,710. This inflation-adjusted figure is the one to compare with your future goals.',
        ],
      },
      {
        title: 'Step-up SIP and lump sum',
        paragraphs: [
          'A step-up SIP raises the monthly amount by a fixed percentage every year. Starting at ₹5,000 and stepping up 10% a year for 15 years at the same 12%, you would invest ₹19,06,349 in total and the projection reaches ₹43,41,925. A lump sum of ₹1,00,000 at 12% for 10 years grows to about ₹3,10,585.',
          'The year-by-year table shows invested amount against value each year, which makes it easy to see when growth overtakes your own contributions.',
        ],
        list: ['Change one number at a time to see which one matters most: usually the amount and the time.', 'Pick a conservative return if you are planning for a fixed goal.', 'Mutual fund investments are subject to market risk; this tool does not give investment advice.'],
      },
    ],
  },

  'gst-calculator': {
    heading: 'How to add or remove GST, and what CGST, SGST and IGST mean',
    see: ['invoice-generator', 'percentage-calculator', 'text-toolkit', 'emi-calculator'],
    sections: [
      {
        title: 'Adding GST to a price',
        paragraphs: [
          'To add GST, multiply the price by the rate and add it on. For a price before GST of ₹1,000 at 18%, the GST is ₹180 and the total is ₹1,180. When the sale is within one state, that GST is split equally: CGST ₹90 (central) and SGST ₹90 (state).',
          'When the sale is to a customer in another state, the whole amount is charged as IGST instead. ₹2,000 at 5% sold across states gives IGST of ₹100 and a total of ₹2,100. Use the "Other state (IGST)" option for that case.',
        ],
      },
      {
        title: 'Removing GST from a GST-inclusive price',
        paragraphs: [
          'A common mistake is to subtract 18% from a GST-inclusive price. The GST is 18% of the price before tax, not of the total, so you divide by 1.18 instead. From ₹1,180 including 18% GST, the price before GST is ₹1,000 and the GST is ₹180. Choose "Remove GST" and the calculator does this for you, exact to the paisa.',
        ],
      },
      {
        title: 'Choosing the right rate',
        paragraphs: [
          'The calculator offers the common slabs (0, 3, 5, 12, 18, 28 and 40%) and lets you type any other rate. The rate that applies depends on the product or service and can change when the GST Council revises it, so check the latest notification or ask your accountant before you invoice.',
        ],
        list: ['The CGST and SGST halves are rounded so they always add up to the total GST.', 'For a full tax invoice with GSTIN, HSN and a payment QR, use the GST Invoice Generator.', 'This tool is a calculator, not tax advice.'],
      },
    ],
  },

  'percentage-calculator': {
    heading: 'Percentages, discounts and profit margin made simple',
    see: ['gst-calculator', 'emi-calculator', 'bill-splitter', 'unit-converter'],
    sections: [
      {
        title: 'The three questions behind most percentage sums',
        paragraphs: [
          'What is X% of Y? Divide X by 100 and multiply by Y: 12% of ₹2,500 is ₹300. What percent is A of B? Divide A by B and multiply by 100. How much did a value change? Subtract the old value from the new, divide by the old value and multiply by 100: a rise from ₹80,000 to ₹92,000 is a 15% increase.',
          'The calculator shows the working under every answer, so you can check it or copy the method into your own sheet.',
        ],
      },
      {
        title: 'Two discounts are not added together',
        paragraphs: [
          'A "40% off plus an extra 10% coupon" is not 50% off. The second discount applies to the already reduced price. On ₹2,000, 40% off gives ₹1,200 and a further 10% gives ₹1,080, so you save ₹920, an effective 46%. Enter both discounts to see the real final price and the effective percentage.',
        ],
      },
      {
        title: 'Margin and markup are different',
        paragraphs: [
          'Markup is profit as a percentage of cost; margin is profit as a percentage of the selling price. If you buy for ₹800 and sell for ₹1,000, your profit is ₹200: a 25% markup but a 20% margin. Mixing them up is the most common pricing error for small sellers. The tool converts between them and can find the selling price for a margin or markup you want.',
        ],
        list: ['Use margin to compare against targets stated as "profit on sales".', 'Add GST separately with the GST Calculator.'],
      },
    ],
  },

  'bill-splitter': {
    heading: 'How to split a bill fairly, and settle a group trip in the fewest payments',
    see: ['percentage-calculator', 'gst-calculator', 'unit-converter', 'emi-calculator'],
    sections: [
      {
        title: 'Splitting a restaurant bill',
        paragraphs: [
          'Enter the bill, the number of people, and optionally tax and tip. For a ₹3,200 bill with 5% tax and a 10% tip shared by four people, the total is ₹3,680 and each person pays ₹920. The tool divides in whole paise, so the shares always add up to exactly the total and nobody is short by a rupee.',
          'Turn on "round up per person" when you want easy amounts to collect; the extra is shown so the table stays honest.',
        ],
      },
      {
        title: 'Group expenses: who pays whom',
        paragraphs: [
          'On a trip, different people pay for different things. Add each expense with who paid and who shared it, and the tool works out each person\'s balance. It then lists the fewest transfers that settle everyone: if A owes B and B owes C, A can often pay C directly and skip a step.',
          'You can exclude someone from an expense they did not share, for example a cab that only three of five people used.',
        ],
        list: ['Your groups are saved on your own device only.', 'Settle in UPI by sending exactly the amounts shown.', 'Check the list of expenses before settling; the result is only as good as what was entered.'],
      },
    ],
  },

  'bmi-calorie-calculator': {
    heading: 'BMI with Indian cut-offs, daily calories and water: what the numbers mean',
    see: ['meal-planner', 'workout-planner', 'age-date-calculator', 'unit-converter'],
    sections: [
      {
        title: 'Why this calculator shows two BMI scales',
        paragraphs: [
          'BMI is weight in kilograms divided by height in metres squared. The WHO scale calls 18.5 to 24.9 "healthy". Many Indian and Asian guidelines use stricter cut-offs because health risks such as diabetes begin at lower BMI in South Asian populations: 23 and above is flagged as "overweight (at risk)".',
          'For a person who is 170 cm and 70 kg, BMI is 24.2. On the WHO scale that is "healthy weight"; on the Indian scale it falls in "overweight (at risk)". The calculator shows both and a healthy weight range for your height: about 53.5 to 66.2 kg using the Indian cut-offs.',
        ],
      },
      {
        title: 'Calories, protein and water',
        paragraphs: [
          'Daily calories are estimated with the Mifflin-St Jeor equation for your resting needs (BMR), multiplied by an activity factor. For a 30-year-old man, 170 cm and 70 kg, with light activity, resting needs are about 1,618 kcal and maintenance is about 2,224 kcal. The tool also shows a lower figure for weight loss and a higher one for gaining weight, a protein range (56 to 112 g in this example) and about 2.5 litres of water.',
          'These are estimates for adults. They do not account for muscle mass, pregnancy, age under 18 or medical conditions.',
        ],
        list: ['BMI is a screening number, not a diagnosis. Athletes can score high without excess fat.', 'Speak to a doctor or dietitian before a major diet change.', 'You can enter feet and inches, or pounds, instead of cm and kg.'],
      },
    ],
  },

  'age-date-calculator': {
    heading: 'Calculate exact age, days between dates and working days',
    see: ['bill-splitter', 'day-planner', 'emi-calculator', 'unit-converter'],
    sections: [
      {
        title: 'Exact age in years, months and days',
        paragraphs: [
          'Enter a date of birth and the tool counts complete years, then months, then days, the way a birth certificate or form expects. For someone born on 15 August 2000, the age on 2 December 2026 is 26 years, 3 months and 17 days, which is 9,605 days. It also tells you the weekday you were born (a Tuesday in this example) and that the next birthday is a Sunday, 256 days away, when you turn 27.',
          'Leap years are handled correctly, including people born on 29 February.',
        ],
      },
      {
        title: 'Days between two dates, and working days',
        paragraphs: [
          'The gap between 2 December 2026 and 31 March 2027 is 119 days: 17 weeks, or 3 months and 29 days. Of those, 85 are working days (Monday to Friday). Use that to plan notice periods, project deadlines or interest periods. Public holidays are not subtracted, so reduce the count yourself for those.',
          'You can also add or subtract years, months or days from any date, for example to find a due date or a warranty end date. When the gap between two dates is calculated, the start date is counted and the end date is not.',
        ],
        list: ['Dates run from the year 1900 to 2200.', 'The calculation happens in your browser; the dates you enter are not stored or sent.'],
      },
    ],
  },

  'unit-converter': {
    heading: 'Convert units, including Indian ones like guntha, gaj, quintal and tola',
    see: ['percentage-calculator', 'bmi-calorie-calculator', 'text-toolkit', 'age-date-calculator'],
    sections: [
      {
        title: 'Indian land and weight units',
        paragraphs: [
          'Property and farming in India still use local units. The converter includes the common ones with fixed values: 1 guntha is 1,089 square feet (about 101.17 square metres); 1 acre is 43,560 square feet, which is exactly 40 guntha; 1 gaj (square yard) is 9 square feet. For weight, 1 quintal is 100 kg and 1 tola is 11.6638 grams.',
          'Some units vary by state or by trade (a bigha, for example, is not the same everywhere), so they are not guessed here. Always check the unit your local records use.',
        ],
      },
      {
        title: 'Everyday conversions',
        paragraphs: [
          'Choose a category (length, weight, area, volume, speed, data, time or temperature), type a value in either box and the other updates live. It works both ways, so you can start from the unit you have or the one you need. Temperature conversions use the correct offsets, not just multiplication.',
          'The tool works offline once the page has loaded, which is handy at a site visit or a market with poor signal.',
        ],
        list: ['Data units list both decimal (KB = 1,000 bytes) and binary (KiB = 1,024 bytes), which is why a drive sold as 500 GB shows less on a computer.', 'Months and years use averages (30.44 days and 365.25 days), so use the Age & Date Calculator for exact calendar gaps.', 'Results are rounded sensibly; extremely large or small numbers switch to scientific notation.'],
      },
    ],
  },

  'password-generator': {
    heading: 'How to make a strong password, passphrase or PIN, and check one',
    see: ['text-toolkit', 'qr-code-generator', 'unit-converter', 'resume-keyword-matcher'],
    sections: [
      {
        title: 'Why length beats cleverness',
        paragraphs: [
          'The strength of a password comes from how many guesses an attacker would need. Every extra character multiplies that number. A random 16-character password using lowercase, uppercase, digits and symbols is roughly 100 bits strong, out of reach of any guessing attack today, while a short word with a number swapped for a letter falls in seconds.',
          'The generator uses your browser\'s cryptographically secure random number generator, the same source used for encryption keys. The password is created on your device and is never sent anywhere.',
        ],
      },
      {
        title: 'Passwords, passphrases and PINs',
        paragraphs: [
          'Use a password for accounts where a password manager fills it in. Use a passphrase (several random words) for something you must type or remember, such as a laptop login or your password manager itself. Use a PIN only where the service demands digits, and make it as long as it allows.',
          'The "Check a password" tab estimates strength honestly: it recognises common passwords and patterns, and it says how long a fast attacker would need. It cannot know whether your password has leaked elsewhere, so never reuse one.',
        ],
        list: ['Use a different password for every account, with a password manager to remember them.', 'Turn on two-step verification for email, banking and UPI apps.', 'Avoid look-alike characters (I, l, 1, O, 0) if you will read the password aloud or type it by hand.'],
      },
    ],
  },

  'text-toolkit': {
    heading: 'Word counter, case changer and amount in words (lakh and crore)',
    see: ['gst-calculator', 'invoice-generator', 'rewrite-fix', 'password-generator'],
    sections: [
      {
        title: 'Counting words, characters and reading time',
        paragraphs: [
          'Paste any text to see words, unique words, characters (with and without spaces), sentences, paragraphs, lines, and the time it takes to read or speak it. It counts Hindi and other Indian-language text correctly, not just English. Platform limits are easy to check this way: a standard post on X is limited to 280 characters, and an Instagram caption to 2,200.',
          'The keyword list shows the words you use most, which helps you spot overused terms in an article or cover letter.',
        ],
      },
      {
        title: 'Amount in words for cheques and invoices',
        paragraphs: [
          'Type an amount and get it in words using the Indian system. 1,25,000 becomes "One Lakh Twenty-Five Thousand Rupees Only", and 12,34,567.50 becomes "Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven Rupees and Fifty Paise Only". Copy it straight into a cheque, a receipt or an invoice.',
        ],
      },
      {
        title: 'Clean-up, case and find and replace',
        paragraphs: [
          'Change text to UPPER, lower, Title or Sentence case (or camelCase, snake_case and kebab-case for developers), trim spaces, remove blank lines or duplicate lines, sort lines A to Z or Z to A, reverse or number them, turn a heading into a URL slug, or find and replace across the whole text, with optional regular expressions and case matching.',
        ],
        list: ['Nothing you paste leaves your browser.', 'Text is limited to 500,000 characters to keep the page responsive.'],
      },
    ],
  },

  'day-planner': {
    heading: 'How to turn a to-do list into a realistic day plan',
    see: ['study-planner', 'age-date-calculator', 'content-calendar', 'text-toolkit'],
    sections: [
      {
        title: 'Plan with time, not just a list',
        paragraphs: [
          'A to-do list says what; a plan says when. Enter each task with an estimate of minutes and a priority, pin any task that must happen at a set time (a meeting, for example), and set when your day starts and ends. The planner fills the free gaps with the highest-priority work first, adds a lunch break and short breaks, and shows the day as time blocks.',
          'If your tasks do not fit, the planner does not quietly drop the lowest ones. A "Needs attention" box lists what could not be scheduled and how many minutes are short, so you can decide what to move or cut. You can also set how long you focus before a break, the length of breaks and lunch, and a gap after each task.',
        ],
      },
      {
        title: 'Add it to your calendar',
        paragraphs: [
          'Download the plan as an .ics file and open it with Google Calendar, Apple Calendar or Outlook to add the blocks as events. That gives you reminders on your phone without installing anything or signing in.',
        ],
        list: ['Estimate honestly: most tasks take longer than you expect, so add buffer.', 'Put the hardest task in the time of day when you focus best.', 'Your tasks stay in your browser and are not uploaded.'],
      },
    ],
  },
};
