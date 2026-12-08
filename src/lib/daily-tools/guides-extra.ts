import type { GuideSection } from './guides';

/**
 * One extra, practical section for the guides that would otherwise be short. Same rules as the other guide files:
 * useful, true to the tool, no invented claims.
 */
export const GUIDES_EXTRA: Record<string, GuideSection[]> = {
  'x-video-downloader': [
    {
      title: 'Step by step, on phone or computer',
      paragraphs: [
        'In the X app or on the website, open the post with the video, tap or click the share icon under it and choose "Copy link". Paste that link into the box here and start the lookup. When the qualities appear, pick one and save the file; on a phone it goes to your downloads or gallery.',
        'Higher qualities make larger files. A 720p version is a good balance for sharing; the smallest version is best when you are saving mobile data or the video is only for reference.',
      ],
    },
  ],
  'youtube-thumbnail-downloader': [
    {
      title: 'Links it understands',
      paragraphs: [
        'Any normal YouTube address works: youtube.com/watch?v=..., the short youtu.be/... form from the share button, Shorts addresses, live links and embed links. If you paste a playlist link, open one video from it and copy that video\'s link instead.',
        'For your own thumbnails, the sizes above are also a guide: use a bold image with few words and strong contrast so it stays readable at the small 320 by 180 size shown in search results and on phones.',
      ],
    },
  ],
  'linkedin-video-downloader': [
    {
      title: 'Step by step',
      paragraphs: [
        'On LinkedIn, open the post, tap the three dots at the top right of the post and choose "Copy link to post". Paste it into the box here and start the lookup. The tool lists the qualities LinkedIn offers; choose one and the file saves to your device as an MP4.',
        'If you only need the video for a presentation, a medium quality is usually enough and much smaller than the highest one.',
      ],
    },
  ],
  'trip-planner': [
    {
      title: 'How to get a better itinerary',
      paragraphs: [
        'Say how fast you like to travel ("two main sights a day, slow evenings"), whether anyone has difficulty walking, the season you are going in, and any must-sees or foods. Mention how you will get around (own car, trains, local taxis), because that changes what fits in a day. A weak request is "Goa 3 days"; a strong one is "Goa, 3 days in December, two friends, mid-range budget, beaches and food, no early mornings".',
      ],
    },
  ],
  'caption-writer': [
    {
      title: 'Describing the post well',
      paragraphs: [
        'Include what is shown, the feeling you want and any detail worth mentioning: a price, a date, a place, an offer end time. "Photo of our new cold coffee, launch offer till Sunday, playful tone" gives more to work with than "coffee post". For festivals and sales, say the exact offer so the caption can make a clear call to action instead of a vague one.',
      ],
    },
  ],
  'resume-keyword-matcher': [
    {
      title: 'How to read the results',
      paragraphs: [
        'Start with the missing words the job post repeats most: they are weighted higher. Look for phrases as well as single words (for example "stakeholder management"), and check whether you already have the idea under a different name before adding anything. Put true missing terms where a reader would expect them: in a skills list, in your summary or inside a bullet that shows the skill in use.',
      ],
    },
  ],
  'bill-splitter': [
    {
      title: 'Fair splits when things are not equal',
      paragraphs: [
        'If one person ordered much more, add the items as separate expenses shared only by the people who had them. Shared items such as starters can go on the whole group. For a trip, add each expense as it happens, so you do not have to remember everything at the end, then settle in one round of UPI payments using the amounts shown.',
      ],
    },
  ],
  'workout-planner': [
    {
      title: 'How a beginner week is usually organised',
      paragraphs: [
        'With three days a week, most beginners do well with full-body sessions on alternate days so muscles can recover; with four or five days, plans often split into upper and lower body or push, pull and legs. Tell the planner how many days you can really commit to: a plan you can follow every week beats a harder one you skip.',
      ],
    },
  ],
  'rewrite-fix': [
    {
      title: 'Which goal to choose',
      paragraphs: [
        'Choose "grammar only" when you are happy with the wording and want a safety check. Choose "clarity" when a reader might get lost. Choose "shorten" for messages and posts with a limit, "formal" for offices and institutions, "friendlier" for customers and colleagues, "persuasive" for sales and applications, and "simplify" for readers who are not comfortable with long sentences.',
      ],
    },
  ],
  'day-planner': [
    {
      title: 'Time-blocking habits that work',
      paragraphs: [
        'Add a few minutes of buffer to every estimate, keep your hardest task for the time of day when you focus best, and group small tasks (calls, replies, payments) into one block. Plan the day the evening before so you start with a clear first step.',
      ],
    },
  ],
  'resume-bullet-improver': [
    {
      title: 'A simple formula for a strong bullet',
      paragraphs: [
        'Start with an action verb, say what you did, how or with which tools, and end with the result: "Redesigned the weekly report in Excel, cutting preparation time from 3 hours to 1". The numbers in that example are only an illustration of the shape; use your own real figures. If you cannot measure a result, describe the scope or the outcome instead: the size of the team, the number of customers or the problem you solved.',
      ],
    },
  ],
  'linkedin-post-writer': [
    {
      title: 'Which kind of post to write',
      paragraphs: [
        'A story works when something went wrong or surprised you. A lessons post suits a project or year you can sum up in a few points. A milestone post marks a job, certificate or launch and thanks the people who helped. An opinion post works when you can back a view with experience. A hiring post should state the role, location and how to apply in the first lines.',
      ],
    },
  ],
  'meal-planner': [
    {
      title: 'Budget and prep tips',
      paragraphs: [
        'Set your daily budget honestly and check the grocery list against what is already in your kitchen. Cook dal, rice, chopped vegetables and chutneys in batches, and use the same base ingredients in different dishes during the week to cut waste. Seasonal vegetables from the local market usually keep both cost and variety in your favour.',
      ],
    },
  ],
  'pdf-tools': [
    {
      title: 'Which feature for which job',
      paragraphs: [
        'Use Merge to combine files into one submission. Use Split or Extract when a form wants only certain pages. Use Delete to remove blank or confidential pages before sharing. Use Rotate for pages that were scanned sideways, Reorder to fix the page order, and Images to PDF when you have photos of documents taken with your phone.',
      ],
    },
  ],
  'what-is-my-ip': [
    {
      title: 'Common questions it answers',
      paragraphs: [
        'Why does a website think I am in another city? Because location databases map your address to the provider\'s nearest hub, which may be a big city some distance away. Why does my office see a different address from my phone? Office Wi-Fi and mobile data use different providers, so each has its own public address. Why is a site blocking me? Some services block addresses linked to VPNs or data centres; switching the VPN off or changing networks usually fixes it.',
      ],
    },
  ],
  'json-formatter': [
    {
      title: 'A quick workflow for API responses',
      paragraphs: [
        'Copy the response from your browser\'s developer tools (Network tab, Response), paste it here, and read the counts: objects, arrays, keys and how many levels deep the data goes. Deep nesting is a hint to flatten the data before showing it in a table. Sort the keys and pretty-print two responses, then paste both into the Diff Checker to see exactly which fields changed between two API calls or two environments.',
      ],
    },
  ],
  'base64-encoder-decoder': [
    {
      title: 'Data URLs for images',
      paragraphs: [
        'The File to Base64 tab turns a small image into a data URL such as data:image/png;base64,iVBOR... that you can paste straight into an HTML img tag or a CSS background, with no separate file to host. Keep it for icons and small images: Base64 makes files about a third larger and the browser cannot cache them separately, so large photos load slower this way. The tool shows the size before and after so you can judge.',
      ],
    },
  ],
  'diff-checker': [
    {
      title: 'Reading the result',
      paragraphs: [
        'Line numbers on each side refer to the original and changed texts. In the side-by-side view a red cell on the left with an empty right cell means the line was deleted; a green cell on the right alone means it was added. Changed lines appear on both sides with the edited words highlighted. In the one-column view, lines starting with a minus were removed and lines starting with a plus were added, the same style git uses.',
      ],
    },
  ],
  'color-picker': [
    {
      title: 'Picking colours from a photo or logo',
      paragraphs: [
        'Upload an image and click anywhere on it to read the colour under your cursor. The tool also groups the image\'s pixels and lists its main colours as a palette, which is a quick way to match a brand colour from a logo file or build a colour scheme from a photo. For an exact brand colour, ask for the official HEX code: compressed images can shift colours slightly.',
      ],
    },
  ],
  'signature-maker': [
    {
      title: 'Typed signatures',
      paragraphs: [
        'If drawing is awkward, switch to Type, enter your name and choose one of the handwriting styles. The styles use cursive fonts installed on your device, so the choice can differ between phones and computers. A typed signature suits email footers and informal documents; for anything where your signature is compared with official records, draw it so it matches the one on your PAN card or bank documents.',
      ],
    },
  ],
  'barcode-generator': [
    {
      title: 'EAN-13 or QR code?',
      paragraphs: [
        'Use an EAN-13 barcode when a shop\'s billing scanner, a marketplace or a distributor needs to identify the product: it holds only the 13-digit number. Use a QR code when you want customers to open something with their phone camera, such as a website, a UPI payment or a product manual. Many packages carry both: the EAN-13 for billing and a QR code for customers.',
      ],
    },
  ],
  'url-shortener': [
    {
      title: 'Step by step',
      paragraphs: [
        'Sign in with your free account, paste the long link and, if you like, type a custom ending using letters, numbers, hyphens or underscores. Press Shorten link and copy the result, or download its QR code. Your links are listed underneath with their click counts, newest first; delete any link you no longer need and it stops working straight away. Each account can keep up to 500 links.',
      ],
    },
  ],
  'youtube-title-generator': [
    {
      title: 'Long videos vs Shorts',
      paragraphs: [
        'Choose YouTube Short and the generator writes shorter titles of under 60 characters and a brief description without chapters, because Shorts are discovered mostly in the Shorts feed rather than search. For long videos, it writes search-friendly titles, a fuller description with chapters, and thumbnail text. In both cases, add the hashtags it suggests at the end of the description, not in the title.',
      ],
    },
  ],
  'business-name-generator': [
    {
      title: 'Name styles explained',
      paragraphs: [
        'Modern and short gives one-word, brandable names that are easy to fit in a logo. Indian or Sanskrit roots draws on meaningful Indian words. Descriptive names say what you do, which helps local search but can be hard to trademark. Playful names are memorable for food, kids and lifestyle brands. Premium names sound refined for fashion, jewellery and consulting. Mixed gives a spread of all of them.',
      ],
    },
  ],
  'instagram-bio-generator': [
    {
      title: 'Bio ideas by account type',
      paragraphs: [
        'A small business bio should name the product, the area you deliver to and how to order. A creator bio should say what people get from following, such as weekly recipes or budget travel tips, and how often. A professional or freelancer bio should state the service, the kind of clients and a way to book. A personal bio can be lighter: a few things you love and where you are based. Update it whenever your offer or location changes.',
      ],
    },
  ],
  'fancy-text-generator': [
    {
      title: 'Where people use it',
      paragraphs: [
        'Common uses are an eye-catching first line in an Instagram bio, a styled name on WhatsApp or Telegram, a gaming nickname, a heading in a LinkedIn or Facebook post, and decorative text in YouTube channel descriptions. Copy one style at a time and preview it on the app before saving. If a platform strips or rejects the characters, it usually means that field accepts plain text only. Mixing one styled word with plain text often looks better than styling a whole sentence.',
      ],
    },
  ],
  'spin-the-wheel': [
    {
      title: 'Classroom ideas',
      paragraphs: [
        'Teachers use the wheel to pick who answers next, choose a topic for a quick quiz, assign roles in a group project, or decide the order of presentations with "remove the winner" switched on so nobody is picked twice. Make teams splits a class list into balanced groups in one click. Because the list is saved on the device, a class roster stays ready for the next lesson.',
      ],
    },
  ],
  'online-timer': [
    {
      title: 'Tips for each mode',
      paragraphs: [
        'Timer: tap a preset or type hours, minutes and seconds, then press Start; Pause keeps the remaining time. Stopwatch: press Lap to record a split without stopping; each lap shows its own time and the running total. Pomodoro: set focus and break lengths before starting; the timer switches automatically and counts finished rounds. Allow notifications when asked if you want an alert while working in another tab.',
      ],
    },
  ],
  'internet-speed-test': [
    {
      title: 'What speed do you need?',
      paragraphs: [
        'Browsing, email and WhatsApp calls work on 5 to 10 Mbps. HD streaming needs about 5 Mbps per screen and 4K about 25 Mbps. Video calls need a steady 3 to 5 Mbps in both directions, so upload matters if you work from home. Online gaming cares more about low ping and jitter than raw speed. Add up what your household uses at the same time to judge whether your plan is enough.',
      ],
    },
  ],
  'typing-speed-test': [
    {
      title: 'Tracking your progress',
      paragraphs: [
        'Your best net WPM is saved in this browser, so take the same length of test each time and compare like with like: a 30-second score is usually higher than a 5-minute one. Each new test uses a different passage, which stops you memorising the text. Share a result to keep yourself accountable, or challenge friends to beat your score.',
      ],
    },
  ],
};
