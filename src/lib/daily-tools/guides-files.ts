import type { ToolGuide } from './guides';

/** File, media, invoice and resume tools. Features and limits match what each tool really does. */
export const GUIDES_FILES: Record<string, ToolGuide> = {
  'pdf-converter': {
    heading: 'How to convert a PDF to Word, Excel or text without uploading it',
    see: ['pdf-tools', 'image-converter', 'text-toolkit', 'invoice-generator'],
    sections: [
      {
        title: 'Which output should you choose?',
        paragraphs: [
          'Pick Word (.docx) when you want to edit a report or letter; Excel (.xlsx) when the PDF is mostly tables, such as a statement or a price list; Text or Markdown when you only need the words; HTML for a web page; and Images when you want each page as a PNG or JPG.',
          'The converter reads where every piece of text sits on the page, then rebuilds headings, paragraphs, bullet lists and tables from those positions. That is why a table comes out as a real table rather than a jumble of numbers.',
        ],
      },
      {
        title: 'Your file stays on your device',
        paragraphs: [
          'The PDF is opened and converted inside your browser, so a contract, payslip or bank statement is never sent to a server. Because nothing is uploaded, there is no queue and no daily limit; the limit is the memory of your phone or computer (files up to about 100 MB are supported).',
        ],
      },
      {
        title: 'What it cannot do, and what to do instead',
        paragraphs: [
          'Scanned PDFs are pictures of text, so there is no text to extract and the converter does not do OCR. Use the Images option for scans. Password-protected PDFs cannot be opened until you remove the password. The Word file keeps the content and structure, but not the exact design, fonts or columns, so treat it as an editable starting point and check it before sending it on.',
        ],
        list: ['Complex multi-column layouts may need tidying after conversion.', 'Headers and footers that repeat on every page are removed so they do not clutter the text.', 'To shrink a PDF, convert pages to images and then use "Images to PDF" in the PDF Toolkit.'],
      },
    ],
  },

  'pdf-tools': {
    heading: 'Merge, split and reorder PDF pages for free, with no watermark',
    see: ['pdf-converter', 'image-converter', 'invoice-generator', 'resume-builder'],
    sections: [
      {
        title: 'What you can do',
        paragraphs: [
          'Merge several PDFs into one in the order you choose (up to 30 files). Split a long PDF into parts, or pull out only the pages you need. Delete pages, rotate them, or reorder them by typing the new page order, for example 3, 1, 2. You can also turn JPG, PNG or WebP photos and scans into a single PDF, which is handy for submitting documents as one file.',
        ],
      },
      {
        title: 'These are real edits, not conversions',
        paragraphs: [
          'The tool copies pages across exactly as they are, so text stays selectable and images keep their quality. Nothing is re-rendered, nothing is stamped with a watermark, and nothing is uploaded: the work happens in your browser, for PDFs up to 100 MB.',
          'It rearranges PDFs; it does not compress them. If you need a smaller file, export the pages as JPG images with the PDF Converter and combine them again here.',
        ],
      },
      {
        title: 'Common jobs',
        paragraphs: [
          'Combine a scanned Aadhaar, PAN and photo into one PDF for a form. Remove the blank last page from a document. Put the cover letter before your resume in one application file. Rotate pages that were scanned sideways.',
        ],
        list: ['Check the page order in the preview before you download.', 'Keep the original files until you have opened the result.', 'Password-protected PDFs must be unlocked first.'],
      },
    ],
  },

  'favicon-generator': {
    heading: 'How to make a favicon pack and add it to any website',
    see: ['image-converter', 'qr-code-generator', 'pdf-tools', 'text-toolkit'],
    sections: [
      {
        title: 'What is in the pack',
        paragraphs: [
          'A modern site needs more than one icon file. The generator creates favicon.ico (with 16, 32 and 48 pixel versions inside), separate 16, 32 and 48 pixel PNGs, the 180 pixel Apple touch icon for iPhone home screens, the 192 and 512 pixel icons for Android and installable web apps, a site.webmanifest, and the exact HTML to paste into your page.',
          'Each size is drawn from your original image rather than shrunk from one big file, so the tiny icons stay sharp. Start from a square image of at least 512 by 512 pixels with a simple shape: small details disappear at 16 pixels.',
        ],
      },
      {
        title: 'Installing it',
        paragraphs: [
          'Upload the files to the root folder of your website so that /favicon.ico works, then paste the HTML lines into the head of your pages. In Next.js, put favicon.ico in the app folder and the PNGs in public. In WordPress, upload the 512 pixel PNG under Appearance, Customize, Site Identity. In Shopify, use the 512 pixel PNG in theme settings. The ZIP includes a README with these steps.',
        ],
      },
      {
        title: 'If you still see the old icon',
        paragraphs: [
          'Browsers keep favicons in cache for a long time. Open your site in a private window, or clear the site data, to check the new one. Search engines can take days or weeks to refresh the icon shown next to your site in results.',
        ],
        list: ['Choose square, rounded or circle shapes, and add padding and a background colour.', 'The preview shows how the icon looks in a browser tab.', 'Your image is processed in your browser and never uploaded.'],
      },
    ],
  },

  'image-converter': {
    heading: 'Convert and compress images to JPG, PNG or WebP, and cut file size',
    see: ['pdf-tools', 'favicon-generator', 'qr-code-generator', 'pdf-converter'],
    sections: [
      {
        title: 'JPG, PNG or WebP: which should you pick?',
        paragraphs: [
          'JPG suits photographs and is accepted everywhere. PNG is lossless and keeps transparency, so it is best for logos, screenshots and graphics, but it makes large files for photos. WebP is usually the smallest at the same visual quality and is supported by all current browsers, which makes it a good choice for websites.',
          'JPG has no transparency, so transparent areas become white when you convert a PNG to JPG.',
        ],
      },
      {
        title: 'Shrinking files for forms and websites',
        paragraphs: [
          'Many government and job portals set an upload limit such as 100 KB or 2 MB. Set a maximum width or height to resize, then lower the quality slider: around 70 to 85% is usually the sweet spot where the file is much smaller and the difference is hard to see. Each file shows its exact before and after size, and you can convert up to 50 images at once and download them as a ZIP.',
          'Images are only ever made smaller, never stretched. Converting also removes hidden photo metadata, such as the GPS location and camera details, from the copy, which is useful before you share pictures publicly.',
        ],
      },
      {
        title: 'Good to know',
        paragraphs: [
          'Converting an already small, heavily compressed JPG to PNG can make it bigger; the tool shows the change honestly. iPhone HEIC photos cannot be read by browsers, so export them as JPG from the Photos app first. Animated GIFs become still images. Everything happens on your device and nothing is uploaded.',
        ],
      },
    ],
  },

  'qr-code-generator': {
    heading: 'How to make a UPI, WhatsApp or Wi-Fi QR code that scans every time',
    see: ['invoice-generator', 'favicon-generator', 'image-converter', 'password-generator'],
    sections: [
      {
        title: 'A code for every job',
        paragraphs: [
          'Choose what the code should do. A website code opens a link. A UPI code takes a payment: it uses the standard upi://pay link, which carries your UPI ID, your name and, if you set one, a fixed amount, and is read by GPay, PhonePe, Paytm, BHIM and bank apps. A WhatsApp code opens a chat with your message already typed. A Wi-Fi code lets guests join without typing the password. Contact, email, SMS, phone and location codes are also included.',
          'The form checks what you enter, for example that a UPI ID is shaped correctly and an amount is valid, so you do not print a code that quietly fails.',
        ],
      },
      {
        title: 'Making it scannable',
        paragraphs: [
          'Scanners need a dark code on a light background with enough contrast; light-on-dark or low-contrast colours often fail, and the tool warns you. If you add a logo in the middle, keep it small: the code uses the highest error correction so it still scans, but always test it. Download a PNG (up to 2048 pixels) for screens or an SVG for printing at any size.',
        ],
      },
      {
        title: 'Before you print it',
        paragraphs: [
          'The code stores its information inside itself, so it never expires and nothing about your scans is tracked. That also means it cannot be edited later: if the link or UPI ID changes, make a new code. Test with a small real payment before putting a payment code on a shop counter.',
        ],
        list: ['Print at least 2 cm wide for close scanning and larger for posters.', 'Leave a blank margin around the code.', 'Codes are generated on your device and never uploaded.'],
      },
    ],
  },

  'youtube-thumbnail-downloader': {
    heading: 'How to download a YouTube thumbnail in HD, and the sizes explained',
    see: ['image-converter', 'caption-writer', 'linkedin-post-writer', 'qr-code-generator'],
    sections: [
      {
        title: 'The sizes YouTube makes',
        paragraphs: [
          'Paste any YouTube link (watch, youtu.be, Shorts, live or embed) and the tool lists every thumbnail that exists for that video. The largest is 1280 by 720 pixels (HD), then 640 by 480, 480 by 360, 320 by 180 and a small 120 by 90 version. The best size is shown first and downloads in one click.',
          'Not every video has the HD version: YouTube only creates it for videos uploaded in HD, so older or lower-resolution videos top out at 640 by 480. The tool shows only the sizes that really exist.',
        ],
      },
      {
        title: 'Using thumbnails fairly',
        paragraphs: [
          'A thumbnail belongs to the creator of the video. Use it for reference, review or commentary, or ask for permission, and never present it as your own work. Private videos have no public thumbnail and will not work; public and unlisted videos do.',
        ],
        list: ['Use the largest size for blog covers, then shrink it with the Image Converter.', 'The images come directly from YouTube, not through our servers.', 'For your own videos, YouTube recommends custom thumbnails of 1280 by 720 pixels.'],
      },
    ],
  },

  'linkedin-video-downloader': {
    heading: 'Save a public LinkedIn video as MP4, and when it will not work',
    see: ['linkedin-post-writer', 'x-video-downloader', 'youtube-thumbnail-downloader', 'linkedin-profile-optimizer'],
    sections: [
      {
        title: 'How to use it',
        paragraphs: [
          'On LinkedIn, open the post that contains the video, use "Copy link to post", and paste it here. The tool reads the public post page and lists the qualities LinkedIn offers, for example 720p and 640p with their bitrates, so you can save the one you want as an MP4 file. It never logs in to LinkedIn and nothing needs to be installed.',
          'Your browser downloads the file straight from LinkedIn, so the video does not pass through our server; we only look up its address.',
        ],
      },
      {
        title: 'When it says no video was found',
        paragraphs: [
          'Only public posts with a video uploaded to LinkedIn itself work. The tool cannot fetch image or document posts, LinkedIn Live, private or connections-only posts, or videos hosted elsewhere (such as a YouTube embed). If LinkedIn is limiting requests, wait a few minutes and try again.',
        ],
      },
      {
        title: 'Use it responsibly',
        paragraphs: [
          'The creator owns the video, and LinkedIn\'s terms restrict downloading content. Use this only for videos you made or have permission to save, and never re-upload someone else\'s video as your own. This tool is not affiliated with LinkedIn.',
        ],
      },
    ],
  },

  'x-video-downloader': {
    heading: 'Download an X (Twitter) video or GIF as MP4 from a post link',
    see: ['linkedin-video-downloader', 'youtube-thumbnail-downloader', 'caption-writer', 'text-toolkit'],
    sections: [
      {
        title: 'How it works',
        paragraphs: [
          'Copy the link of a post that has a video or GIF (use "Copy link" from the share menu) and paste it here. The tool reads the post\'s public data and lists every quality X offers, for example 720p, 360p and 270p with their bitrates, then lets you save the one you want as an MP4. It never logs in. X stores GIFs as very short MP4 videos, so a GIF downloads as an MP4 you can open anywhere.',
          'The file comes directly from X\'s servers to your device and never passes through ours.',
        ],
      },
      {
        title: 'Posts it cannot fetch',
        paragraphs: [
          'Private or protected accounts, deleted posts and posts with only text or photos cannot be read. If the post quotes or reposts another post that holds the video, paste the link of that original post instead.',
        ],
      },
      {
        title: 'Rights and etiquette',
        paragraphs: [
          'X\'s terms restrict downloading content and creators own their videos. Save only your own videos or ones you have permission to keep, and never re-post a video that is not yours as if it were.',
        ],
      },
    ],
  },

  'invoice-generator': {
    heading: 'How to create a GST invoice: what it must contain and how to avoid mistakes',
    see: ['gst-calculator', 'qr-code-generator', 'text-toolkit', 'pdf-tools'],
    sections: [
      {
        title: 'What a GST tax invoice contains',
        paragraphs: [
          'A valid tax invoice normally shows the supplier\'s name, address and GSTIN; a unique invoice number (up to 16 characters) and date; the customer\'s details; a description, quantity and HSN or SAC code for each item; the taxable value after discount; the GST rate and amount split into CGST and SGST, or IGST; the place of supply; and the total. The generator has fields for the standard items (check the preview for your own case) and counts your invoice numbers up for you.',
          'GST is calculated line by line in whole paise and summarised by rate, with rounding off and the total written in words. Use CGST and SGST when you sell within your state and IGST when you sell to another state.',
        ],
      },
      {
        title: 'Catching GSTIN typos',
        paragraphs: [
          'A GSTIN has 15 characters: a 2-digit state code, the 10-character PAN, an entity number, the letter Z and a check character. The tool checks the format and the check character, so a mistyped number is flagged before the invoice reaches a customer. It cannot confirm that a GSTIN is active, so verify important ones on the GST portal.',
        ],
      },
      {
        title: 'Get paid faster, and know the limits',
        paragraphs: [
          'Add your UPI ID and the invoice carries a Scan-to-pay QR with the amount already filled in. Your business details are remembered on your own device only. The PDF uses a built-in font, so it shows "Rs." instead of the rupee symbol and supports English letters only. The tool does not create e-invoices (IRN) or e-way bills, and it is not tax advice: confirm the correct rate for your HSN or SAC code with your accountant.',
        ],
        list: ['Invoices are created in your browser and nothing is sent to our servers.', 'Keep a copy of every invoice you issue.'],
      },
    ],
  },

  'resume-builder': {
    heading: 'How to build a one-page resume that job portals can read',
    see: ['resume-keyword-matcher', 'cover-letter-writer', 'resume-bullet-improver', 'linkedin-profile-optimizer'],
    sections: [
      {
        title: 'Pick a design that systems can read',
        paragraphs: [
          'The builder offers six designs: Classic, Modern, Banner, Sidebar, Minimal and Executive. The PDF is made of real, selectable text in a normal reading order, not a picture, which is what most job portals and recruiting software need. Single-column designs are the safest for online applications; the two-column Sidebar design is read less reliably by some portals, so keep it for sending directly to a person.',
          'Your email, phone and LinkedIn links are clickable, and you can download both a PDF and an editable Word file. There is no watermark and no sign-up to build or download, and your resume is saved in your browser only. The optional AI buttons can draft your summary, sharpen a job\'s points and find your skills; they need a free account and send only that text, never your name or contact details.',
        ],
      },
      {
        title: 'What to put in it',
        paragraphs: [
          'Keep to one page up to about ten years of experience and two pages at most for senior roles. Freshers can show education first. Lead each bullet with an action verb and, where you honestly can, a number: "Handled 40+ customer queries a day" says more than "responsible for customer support". The page suggests fixes, such as adding numbers to your bullets, and tells you if you run over one page.',
        ],
        list: ['Use standard headings: Experience, Education, Skills, Projects.', 'Match the wording of the job post where it is true for you (the Resume Keyword Matcher helps).', 'For Hindi or other Indian scripts use the Word download: the PDF designs draw English and other Western letters only, and the page warns you if a character cannot be drawn.'],
      },
      {
        title: 'Before you send it',
        paragraphs: [
          'Read the PDF once on your phone and once on a computer, check spellings and dates, and name the file clearly, such as Priya-Sharma-Resume.pdf. Clearing your browser data removes the saved draft, so download a copy of anything important.',
        ],
      },
    ],
  },

  'resume-keyword-matcher': {
    heading: 'Match your resume to a job post: which keywords are missing?',
    see: ['resume-builder', 'resume-bullet-improver', 'cover-letter-writer', 'linkedin-profile-optimizer'],
    sections: [
      {
        title: 'Why keywords matter',
        paragraphs: [
          'Recruiters and job portals often start by looking for the words that appear in the job post: skills, tools and requirements. Paste the job description and your resume text, and the tool lists the important words and phrases from the job and shows which ones your resume already contains and which are missing. It understands word forms (manage, managed, managing) and phrases such as "google analytics", and it weights words the job post repeats.',
        ],
      },
      {
        title: 'Use it to tailor honestly',
        paragraphs: [
          'The percentage is not an ATS score. No tool can know the exact software an employer uses; it is only the share of the post\'s important words, weighted by repetition, that your resume contains. Add a missing word only if it describes something you have really done, in a natural sentence, because a skill you cannot demonstrate will fail in the interview.',
          'A good routine: match against the posting, add true missing terms to your Skills and Experience bullets, then rebuild your PDF with the Resume Builder.',
        ],
        list: ['Copy the missing words in one click, then decide which to use.', 'Do it again for each different job: one resume rarely fits all.', 'Both texts stay in your browser and are never uploaded.'],
      },
    ],
  },
};
