import type { ToolGuide } from './guides';

/**
 * The AI writing and planning tools. Examples show what to TYPE (good input versus weak input), never an invented
 * "result". Every guide says what the AI is told to do and where its limits are.
 */
export const GUIDES_WRITING: Record<string, ToolGuide> = {
  'email-writer': {
    heading: 'How to write a professional email fast: leave, follow-up and complaint',
    see: ['reply-assistant', 'letter-writer', 'rewrite-fix', 'translator'],
    sections: [
      {
        title: 'Give it a goal, not a draft',
        paragraphs: [
          'The Email Writer works best when you say what you want to achieve, who it is for and any facts that matter. A weak request is "email to manager". A good one is "ask my manager for two days of leave next week, I will hand over the report on Friday". With that, you get a complete email with a subject line, two alternative subjects and a sign-off that matches the tone you pick (professional, friendly, firm or apologetic).',
          'It is built for everyday Indian work and study life: leave requests, payment follow-ups, writing to a professor, or complaining to a service provider, in English, Hindi, Hinglish or nine other languages.',
        ],
      },
      {
        title: 'Make it sound like you',
        paragraphs: [
          'Choose the length first (short, standard or detailed), then use the refine buttons to make it more polite, firmer or shorter without starting over. Replace anything in square brackets, such as a name or date you did not give, before you send.',
        ],
        list: ['Add the deadline or date when one matters; vague emails get vague replies.', 'For a payment reminder, mention the invoice number and amount.', 'Read it once aloud: if it does not sound like you, refine it.'],
      },
      {
        title: 'Privacy and limits',
        paragraphs: [
          'The tool only writes a draft: you copy it into your own email app, so nothing is sent for you. Your input is sent to an AI service to write the result, and your recent drafts are kept only in your own browser. It needs a free account, and each draft counts as one AI run from your daily allowance.',
        ],
      },
    ],
  },

  'reply-assistant': {
    heading: 'How to reply to a difficult message: three versions in the right tone',
    see: ['email-writer', 'rewrite-fix', 'letter-writer', 'caption-writer'],
    sections: [
      {
        title: 'Paste the message, say what you want to convey',
        paragraphs: [
          'Paste the message you received, then describe the outcome you want: "I cannot attend but want to stay friendly", "I want to negotiate the price down by 10%" or "I need more time to pay". You choose the channel (WhatsApp, email, LinkedIn, Instagram or SMS) so the length and style fit, and you get three distinct replies: a short one, a warm one and a detailed one.',
          'You can paste Hindi, English or Hinglish and reply in any of the 12 supported languages.',
        ],
      },
      {
        title: 'When it helps most',
        paragraphs: [
          'Declining politely, answering a client, replying to a pushy relative, handling a late payer or saying no without burning a bridge. Pick the reply closest to your voice and adjust a word or two; a message that sounds like you is more believable than a perfect one.',
        ],
        list: ['Remove names, account numbers and other private details before you paste.', 'The WhatsApp button opens WhatsApp with the text filled in; you choose the contact and press send yourself.', 'Do not send a reply you have not read: the tool cannot know the history between you and the sender.'],
      },
      {
        title: 'What happens to your message',
        paragraphs: [
          'The message is sent to an AI service to write the reply. Your history stays in your own browser. A free account is needed, and each run counts toward your daily AI allowance.',
        ],
      },
    ],
  },

  'rewrite-fix': {
    heading: 'Fix grammar, shorten or change the tone of any text, and see what changed',
    see: ['email-writer', 'translator', 'text-toolkit', 'reply-assistant'],
    sections: [
      {
        title: 'Choose the job',
        paragraphs: [
          'Paste your text and pick one goal: fix grammar only, improve clarity, shorten, make it more formal, friendlier or more persuasive, or simplify it for easy reading. Each goal changes a different thing, so choosing the right one gives a better result than asking for "better".',
          'Unlike tools that rewrite everything silently, this one lists what it changed. That makes it useful for learning, and it helps you keep your own voice: accept the changes you like and ignore the rest.',
        ],
      },
      {
        title: 'Where it works well',
        paragraphs: [
          'Cover letters, emails, assignments, product descriptions, notices and social posts. It handles English, Hindi and Hinglish. The AI is told to keep your meaning and facts, but always read the result, especially for legal, medical or financial text where one word can change the sense.',
        ],
        list: ['The limit is about 6,000 characters per run; for longer documents, work section by section.', 'Fix grammar first, then run a second pass for tone.', 'Use the Text Toolkit to check the word count afterwards.'],
      },
      {
        title: 'Privacy and limits',
        paragraphs: [
          'Your text is sent to an AI service to produce the rewrite. A free account is needed and each run counts toward your daily AI allowance. Your history is stored only in your browser.',
        ],
      },
    ],
  },

  'translator': {
    heading: 'Translate into Hindi, Hinglish and 10 more languages the natural way',
    see: ['rewrite-fix', 'email-writer', 'reply-assistant', 'letter-writer'],
    sections: [
      {
        title: 'Meaning first, not word by word',
        paragraphs: [
          'The Translator detects the language you paste and translates into English, Hindi, Hinglish, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi or Urdu. You pick a natural, formal or casual style, so idioms and polite forms come out the way a person would say them rather than as a literal copy.',
          'Hinglish is Hindi written in English letters with common English words mixed in, the way people type on WhatsApp. For scripts such as Tamil or Bengali, you also get a Roman-letter reading to help you pronounce the text.',
        ],
      },
      {
        title: 'Getting a better translation',
        paragraphs: [
          'Write the source in complete sentences, spell names the way they should appear, and translate in small chunks when the text has different audiences. If a word has two meanings, add a few words of context. Translate back into the original language and compare if the message is important.',
        ],
        list: ['Casual for chat and social media, formal for offices and notices.', 'Keep numbers, dates and names in the same format in both versions.', 'Do not rely on it alone for legal, medical or official documents: have a qualified translator check them.'],
      },
      {
        title: 'Account and privacy',
        paragraphs: [
          'The text is sent to an AI service for translation. A free account is needed and each translation counts toward your daily AI allowance; your history stays in your browser.',
        ],
      },
    ],
  },

  'letter-writer': {
    heading: 'Write a leave, bank, rent or complaint letter in the correct Indian format',
    see: ['email-writer', 'rewrite-fix', 'translator', 'cover-letter-writer'],
    sections: [
      {
        title: 'The format offices and banks expect',
        paragraphs: [
          'A formal Indian letter follows a familiar shape: the sender\'s details and date, the recipient, a clear subject line, a respectful salutation, a short body and a closing such as "Yours faithfully" or "Yours sincerely". Pick the kind of letter (leave for office or school, a bank problem, a consumer complaint, a landlord or rent matter, resignation or experience letters, a fee concession, a society complaint) and describe your situation; the tool arranges it in that format.',
        ],
      },
      {
        title: 'Include the facts that get action',
        paragraphs: [
          'A complaint works when it states what happened, when, what you want and by when. Give dates, amounts, reference or order numbers and the outcome you expect, such as a refund within 15 days. Keep the tone firm and polite; the letter is a record, so avoid anger.',
        ],
        list: ['Leave a placeholder such as [Account No.] instead of typing sensitive numbers into any online tool, and fill them in on your own copy.', 'Keep a signed copy and a proof of delivery for complaints.', 'Choose Hindi as the output language to get the letter in Devanagari with correct formal forms.'],
      },
      {
        title: 'Not legal advice',
        paragraphs: [
          'The result is a well-formatted draft, not a legal document. For a dispute that may go to court or a consumer forum, have a lawyer review it. A free account is needed and each letter counts toward your daily AI allowance.',
        ],
      },
    ],
  },

  'caption-writer': {
    heading: 'Write captions and hashtags that fit Instagram, LinkedIn and X',
    see: ['linkedin-post-writer', 'content-calendar', 'text-toolkit', 'youtube-thumbnail-downloader'],
    sections: [
      {
        title: 'Describe the post, pick the platform',
        paragraphs: [
          'Say what the post is about (a product launch, a festival offer, a travel photo, a class result), choose the platform and the tone, and you get several caption options plus relevant hashtags. Each platform has its own habits: Instagram captions can be long and personal, LinkedIn rewards a clear point of view, and X needs to be short.',
          'Hinglish captions are popular on Instagram and are one of the language choices, alongside Hindi, English and others.',
        ],
      },
      {
        title: 'Limits worth knowing',
        paragraphs: [
          'An Instagram caption can run to 2,200 characters and use up to 30 hashtags, though a handful of relevant ones works better than many. A standard X post is limited to 280 characters. Put the hook in the first line, because only the first line or two show before "more".',
        ],
        list: ['Add your own detail: a name, a place, a price.', 'Check the character count with the Text Toolkit before you post.', 'Each run is freshly generated, so review and personalise every caption.'],
      },
      {
        title: 'Account and privacy',
        paragraphs: [
          'Your description goes to an AI service to write the captions. A free account is needed, each run counts toward your daily AI allowance, and your history is kept only in your browser.',
        ],
      },
    ],
  },

  'content-calendar': {
    heading: 'Plan a 7, 14 or 30 day content calendar with hooks and calls to action',
    see: ['linkedin-post-writer', 'caption-writer', 'day-planner', 'linkedin-profile-optimizer'],
    sections: [
      {
        title: 'Start from a goal and an audience',
        paragraphs: [
          'Describe your business, who you want to reach, the platform, how long the plan should run and how often you can post. Choose a goal: followers, leads, authority, sales or an event. You get content pillars (the few themes your posts keep returning to) and a day-by-day table with the format, a topic with a hook and a call to action for each post.',
          'Because every post is tied to your goal, the calendar leads somewhere instead of being a list of random ideas. It can plan in Hindi or Hinglish, and "Mixed" suggests formats across several platforms.',
        ],
      },
      {
        title: 'From plan to posts',
        paragraphs: [
          'The calendar plans topics, hooks and calls to action; it does not write each post. Turn a row into a full post with the LinkedIn Post Writer or the Caption & Hashtag Writer, then schedule it with the tool you already use. Use the refine buttons to make the plan more practical or more detailed.',
        ],
        list: ['Be specific about your audience: "first-time home buyers in Pune" beats "customers".', 'Post at a pace you can keep; a calm 3-a-week plan beats a 30-day sprint you abandon.', 'Reuse one idea in several formats.'],
      },
      {
        title: 'Account and privacy',
        paragraphs: [
          'Your inputs are sent to an AI service to build the plan. A free account is required, and each plan counts toward your daily AI allowance; your history stays in your browser.',
        ],
      },
    ],
  },

  'linkedin-post-writer': {
    heading: 'How to write a LinkedIn post people read: hooks, structure and endings',
    see: ['linkedin-profile-optimizer', 'caption-writer', 'content-calendar', 'linkedin-video-downloader'],
    sections: [
      {
        title: 'The first two lines decide everything',
        paragraphs: [
          'LinkedIn shows only the first few lines before "see more", so the opening has to earn the click. The writer gives you three different versions of your post, each with a hook for those first lines, short paragraphs that are easy to read on a phone, and the ending you choose: a question, hashtags, both or neither. You also get five alternative opening lines to test.',
          'Choose the kind of post: a story, lessons learned, a milestone, an opinion or a hiring announcement.',
        ],
      },
      {
        title: 'Real details make it believable',
        paragraphs: [
          'The more true detail you provide (what happened, what you learned, a number), the less generic the post sounds. The writer is told not to invent facts, numbers or employers, so anything missing appears as a [placeholder] for you to fill in. Replace them with your real figures before posting.',
        ],
        list: ['One idea per post; end with a single clear question or takeaway.', 'Write in Hinglish if that is how your audience talks.', 'Read it aloud: if you would not say a line, delete it.'],
      },
      {
        title: 'You publish it',
        paragraphs: [
          'The tool does not post to LinkedIn: you copy the text and publish it yourself. A free account is needed and each run counts toward your daily AI allowance; your history stays in your browser.',
        ],
      },
    ],
  },

  'linkedin-profile-optimizer': {
    heading: 'Improve your LinkedIn headline and About section to get found',
    see: ['linkedin-post-writer', 'resume-builder', 'cover-letter-writer', 'resume-keyword-matcher'],
    sections: [
      {
        title: 'Say what you want from LinkedIn',
        paragraphs: [
          'Tell the optimizer what you do and what you want (a job, clients, recruiter attention, a network or a personal brand), and optionally paste your current headline and About text. You get five headline options, a rewritten About section with a strong first three lines, skills and keywords to add, quick wins for the rest of your profile and common mistakes to avoid.',
          'Headlines are written to fit LinkedIn\'s 220-character limit and balance your role, your value and the words people search for, so they read well to humans too.',
        ],
      },
      {
        title: 'Keep it honest and specific',
        paragraphs: [
          'The tool keeps every true fact you give it and uses [placeholders] where you have not supplied an achievement, so your profile stays accurate. Replace each placeholder with a real result, such as a percentage or a client name you are allowed to mention. Specific, true proof is what makes a profile convincing.',
        ],
        list: ['The About section can be up to 2,600 characters, but the first three lines matter most.', 'Add the skills a recruiter would search for, and ask for recommendations.', 'Update your profile photo and banner too: first impressions are visual.'],
      },
      {
        title: 'Account and privacy',
        paragraphs: [
          'Nothing is changed on LinkedIn automatically: you copy the suggestions yourself. The text you give goes to an AI service, a free account is needed, and each run counts toward your daily AI allowance.',
        ],
      },
    ],
  },

  'cover-letter-writer': {
    heading: 'Write a tailored cover letter for a fresher, experienced or career-switch application',
    see: ['resume-builder', 'resume-bullet-improver', 'resume-keyword-matcher', 'email-writer'],
    sections: [
      {
        title: 'What a good cover letter does',
        paragraphs: [
          'A cover letter is short: it names the role, shows how your strengths match what the job needs, and invites the next step. Give the tool the job you want, paste the job description if you have it, and describe your background in a few lines. You get a greeting, an opening that names the role, a short match between your strengths and the job, a closing and an email subject line.',
          'Choose a fresher or recent graduate angle (it leads with education, projects and internships), an experienced angle, or a career-switch angle, then the tone and the length.',
        ],
      },
      {
        title: 'It will not invent your experience',
        paragraphs: [
          'The writer uses only the facts you give. Anything missing, such as the hiring manager\'s name, appears as a [placeholder] to fill in, and it is told not to invent employers, numbers or achievements. Read the letter and delete anything that is not true: you will be asked about it in the interview.',
        ],
        list: ['Paste the full job description; the match is only as good as what the job says.', 'Most employers expect English; check what the company uses before choosing Hindi.', 'Keep it under one page and customise the first paragraph for every company.'],
      },
      {
        title: 'Account and privacy',
        paragraphs: [
          'Your inputs go to an AI service to write the draft. A free account is needed and each letter counts toward your daily AI allowance; your history stays in your browser.',
        ],
      },
    ],
  },

  'resume-bullet-improver': {
    heading: 'Turn weak resume duties into strong, result-focused bullet points',
    see: ['resume-builder', 'resume-keyword-matcher', 'cover-letter-writer', 'linkedin-profile-optimizer'],
    sections: [
      {
        title: 'From responsibilities to results',
        paragraphs: [
          'Most resume bullets list responsibilities: "responsible for customer support". Recruiters want outcomes: "resolved 40+ customer queries a day with a 95% satisfaction rating". Paste your current bullets, or just describe the work, with your job title and, if you have it, the job you are applying for, and you get six to eight rewritten bullets that start with strong action verbs and focus on results.',
          'Choose an achievement-focused, short or detailed style, and add keywords you want worked in where they are true.',
        ],
      },
      {
        title: 'It will not make up numbers',
        paragraphs: [
          'Where a figure would help, you get a clear placeholder such as [X%] and a short list of questions that help you find the real number in your own records: how many, how often, how much faster, how much saved. Inventing results would put false claims on your resume, so fill in only what you can back up.',
        ],
        list: ['Give detail: tools you used, the size of the team, the volume of work.', 'Keep each bullet to one or two lines.', 'Put the strongest bullet first under each job.'],
      },
      {
        title: 'Account and privacy',
        paragraphs: [
          'Your bullets are sent to an AI service to write the improved versions. A free account is needed and each run counts toward your daily AI allowance; your history stays in your browser.',
        ],
      },
    ],
  },

  'meal-planner': {
    heading: 'Plan Indian meals for the week: diet, region, budget and a grocery list',
    see: ['bmi-calorie-calculator', 'workout-planner', 'percentage-calculator', 'trip-planner'],
    sections: [
      {
        title: 'A plan built around how you actually eat',
        paragraphs: [
          'Choose your diet (vegetarian, eggetarian, non-vegetarian, vegan or Jain), your goal, how many days, your regional cuisine and a daily budget in rupees. You get a plan with breakfast, lunch, a snack and dinner, approximate calories, a grocery list and meal-prep tips. The meals use everyday Indian foods you can buy and cook, not imported ingredients.',
          'Type "no onion, no garlic" or any food to avoid, and the plan will work around it.',
        ],
      },
      {
        title: 'Using the plan well',
        paragraphs: [
          'Shop with the grocery list, cook staples in batches and adjust portions to your appetite. Calories shown are estimates: portion size and the amount of oil used change the real figures a lot. For a starting point on how much you need each day, use the BMI & Calorie Calculator.',
        ],
        list: ['Choose a short plan first and repeat the meals you liked.', 'Set a realistic budget; a plan you cannot afford will not last.', 'Drink water through the day and keep protein in every main meal.'],
      },
      {
        title: 'General guidance, not medical advice',
        paragraphs: [
          'This is not a medical diet. If you have diabetes, thyroid or kidney problems, are pregnant or take regular medication, ask a doctor or dietitian first. A free account is needed and each plan counts toward your daily AI allowance.',
        ],
      },
    ],
  },

  'workout-planner': {
    heading: 'Get a weekly workout plan for home or gym, with sets, reps and progression',
    see: ['bmi-calorie-calculator', 'meal-planner', 'day-planner', 'age-date-calculator'],
    sections: [
      {
        title: 'Tell it your goal, level and equipment',
        paragraphs: [
          'Enter your goal, your level, how many days a week you can train, how long each session can be and what equipment you own. You get a day-by-day plan with a warm-up, the exercises, sets and reps, rest times and how to progress each week. Choose "No equipment" for bodyweight workouts, or a simple dumbbell setup for home.',
          'Flag injuries or movements to avoid and the plan will work around them.',
        ],
      },
      {
        title: 'Progress the way a coach would',
        paragraphs: [
          'Start with the sets and reps given, and add a little each week: one more rep, one more set, a slightly heavier weight or a shorter rest. Consistency matters more than intensity. Most people notice more strength and energy within three to four weeks, with visible changes taking longer.',
        ],
        list: ['Warm up every session and keep your form clean before adding load.', 'Sleep and protein matter as much as the workout.', 'Stop if anything hurts; pain is not progress.'],
      },
      {
        title: 'General fitness guidance',
        paragraphs: [
          'This is general guidance, not medical advice. See a doctor before you start if you have a health condition. A free account is needed and each plan counts toward your daily AI allowance; your history stays in your browser.',
        ],
      },
    ],
  },

  'trip-planner': {
    heading: 'Plan a trip day by day, with costs in rupees',
    see: ['meal-planner', 'bill-splitter', 'unit-converter', 'day-planner'],
    sections: [
      {
        title: 'What to tell the planner',
        paragraphs: [
          'Enter your destination, the number of days, your budget style, who is travelling and what you enjoy. You get a day-by-day itinerary with timings, approximate costs in rupees, local food to try, ways to get around and a packing list. The more you say about your group (family with children, friends, a solo traveller) and your pace, the more useful the plan.',
        ],
      },
      {
        title: 'Treat prices as estimates',
        paragraphs: [
          'Hotel, flight and entry prices, and opening hours, change often, so the costs are approximate. Confirm bookings and timings before you travel, check visa and entry rules separately for trips abroad, and keep a buffer for the unexpected. The tool only plans; it does not book anything.',
        ],
        list: ['Plan fewer places per day than you think: travel time is usually the limit.', 'Use the Bill Splitter to share costs fairly with your group on the way.', 'Download offline maps and keep copies of your tickets.'],
      },
      {
        title: 'Account and privacy',
        paragraphs: [
          'Your trip details go to an AI service to write the plan. A free account is needed and each plan counts toward your daily AI allowance; your history stays in your browser.',
        ],
      },
    ],
  },

  'study-planner': {
    heading: 'Make a realistic study timetable for JEE, NEET, UPSC or board exams',
    see: ['day-planner', 'age-date-calculator', 'workout-planner', 'content-calendar'],
    sections: [
      {
        title: 'A plan that counts down to your exam',
        paragraphs: [
          'Tell the planner your exam, your subjects and how strong you feel in each, how many days are left and how many hours you can study. It builds a phase-wise plan that gives more time to your weak subjects, with a weekly timetable, revision cycles and a mock test schedule. It adds breaks and a buffer day each week so the plan stays realistic, and it can write in Hindi or Hinglish.',
        ],
      },
      {
        title: 'Staying on track',
        paragraphs: [
          'If you fall behind, use the weekly buffer day, then run the planner again with fewer days left to rebuild the plan from where you are. Revise on a schedule instead of only before the exam, and take mock tests under real conditions. For a daily schedule with time blocks and calendar reminders, pair it with the Day Planner.',
        ],
        list: ['Be honest about your weak subjects: the plan is only as good as that input.', 'It also works for college semester exams: name the exam and list your subjects.', 'A good plan removes confusion and keeps you consistent, but the studying is still yours; no tool can promise a score.'],
      },
      {
        title: 'Account and privacy',
        paragraphs: [
          'Your inputs go to an AI service to write the plan. A free account is needed and each plan counts toward your daily AI allowance; your history stays in your browser.',
        ],
      },
    ],
  },
};
