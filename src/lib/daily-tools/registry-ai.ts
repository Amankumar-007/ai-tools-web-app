import type { DailyTool } from './registry';

/**
 * On-device AI tools (December 2026): open AI models run inside the visitor's browser with Transformers.js.
 * Free and unlimited because they cost us nothing per use; private because files never leave the device.
 * Each entry names its model (see ml/models.ts for ids, licences and download sizes).
 */

const ON_DEVICE = ['Runs on your device', 'No upload, no sign-in', 'Free and unlimited'];
const PRIVACY = 'Runs on your device with an open AI model. Your files never leave your browser; only the model itself is downloaded once (from Hugging Face) and then cached.';

export const AI_TOOLS: Array<Omit<DailyTool, 'color'>> = [
  // ───────────────────────── Photo
  {
    slug: 'background-remover', name: 'Background Remover', tagline: 'Remove the background from any photo in one click, free.', category: 'On-device AI', kind: 'local', icon: 'Eraser', model: 'ormbg',
    promise: 'Free AI, No Upload', privacy: PRIVACY,
    description: 'Remove image backgrounds free with AI that runs in your browser. Get a transparent PNG or a new colour or photo background. No upload, no sign-in, no watermark.',
    keywords: ['background remover', 'remove background', 'remove bg free', 'transparent background maker', 'background eraser', 'remove background from image', 'photo background remover online'],
    edge: [...ON_DEVICE, 'Transparent PNG, no watermark', 'Swap in a colour or photo'],
    intro: [
      'Drop a photo and the background disappears in a few seconds: people, products, pets, cars and logos all work. Download a transparent PNG for Canva, Meesho or Amazon listings, or put the subject on white, black, any colour or another photo of your choice.',
      'The AI model (ORMBG, Apache-2.0 licence) runs inside your browser. The first time, it downloads once (about 45 MB, or about 90 MB on computers with a capable graphics chip) and is then cached, so your photos are never uploaded to any server. Results are full resolution, without a watermark or a daily limit.',
    ],
    steps: [
      { title: 'Drop your photo', text: 'JPG, PNG or WebP up to 25 MB. The first run downloads the AI model once.' },
      { title: 'Check the cut-out', text: 'Switch between the result and the original. Hair and soft edges are kept.' },
      { title: 'Pick a background and download', text: 'Transparent PNG, or white, black, any colour or your own photo, as PNG or JPG.' },
    ],
    faqs: [
      { question: 'Is this background remover really free?', answer: 'Yes, with no watermark, no credits and no sign-in. The AI runs on your own device, so it costs us nothing each time you use it.' },
      { question: 'Are my photos uploaded?', answer: 'No. The photo is processed inside your browser. Only the AI model is downloaded, once, and then reused from your browser\'s cache.' },
      { question: 'Which photos work best?', answer: 'Photos where the subject is clearly separate from the background: product shots, portraits and pets. Busy scenes with many objects, or a subject the same colour as the background, can need a cleaner photo.' },
      { question: 'Why is the first run slower?', answer: 'The first time, your browser downloads the AI model (about 45 to 90 MB). After that it loads from the cache in seconds, even offline for the same session.' },
    ],
  },
  {
    slug: 'blur-background', name: 'Blur Background', tagline: 'Portrait-mode blur for any photo, like a DSLR.', category: 'On-device AI', kind: 'local', icon: 'Aperture', model: 'ormbg',
    promise: 'Free Portrait Mode, No Upload', privacy: PRIVACY,
    description: 'Blur the background of a photo free, like portrait mode on a DSLR. AI finds the subject, you choose the blur, or a black and white colour splash. No upload.',
    keywords: ['blur background', 'blur photo background', 'portrait mode online', 'background blur editor', 'blur image background free', 'bokeh effect online', 'color splash effect'],
    edge: [...ON_DEVICE, 'Adjustable blur strength', 'Colour splash effect'],
    intro: [
      'Turn an ordinary phone photo into a portrait-mode shot. The AI separates the person or object from the background, blurs only the background, and keeps the subject sharp. Slide the blur from a soft hint to a strong DSLR-style bokeh, or switch the background to black and white for a colour-splash look.',
      'It is useful for profile photos, product shots taken at home, and pictures with a messy room behind you. Everything runs on your device with an open model (ORMBG, Apache-2.0), so your photos stay private.',
    ],
    steps: [
      { title: 'Drop a photo', text: 'Portraits and products work best. JPG, PNG or WebP up to 25 MB.' },
      { title: 'Set the blur', text: 'Move the slider until it looks right, and try the black-and-white background.' },
      { title: 'Download', text: 'Save a full-resolution JPG or PNG.' },
    ],
    faqs: [
      { question: 'How is this different from blurring the whole photo?', answer: 'The AI finds the subject first, so only the background is blurred and the person or product stays sharp, like portrait mode on a phone camera.' },
      { question: 'Can I blur the background of a group photo?', answer: 'Yes, if the people are in front of the background. People far behind the main group may be treated as background and blurred too.' },
      { question: 'Is my photo uploaded?', answer: 'No. The AI runs in your browser, so the photo never leaves your device.' },
    ],
  },
  {
    slug: 'profile-picture-maker', name: 'Profile Picture Maker', tagline: 'A clean DP with a colour background in seconds.', category: 'On-device AI', kind: 'local', icon: 'CircleUserRound', model: 'ormbg',
    promise: 'Free DP Maker, No Upload', privacy: PRIVACY,
    description: 'Make a professional profile picture free: AI removes the background, then pick a gradient, colour or blur and a circle crop. 1080 px for WhatsApp, Instagram and LinkedIn.',
    keywords: ['profile picture maker', 'DP maker', 'pfp maker', 'LinkedIn profile picture', 'WhatsApp DP maker', 'profile photo background change', 'Instagram profile picture'],
    edge: [...ON_DEVICE, 'Auto-centred on your face', 'Gradients made for DPs'],
    intro: [
      'Upload a selfie and get a polished profile picture: the AI cuts you out, centres you, and puts you on a clean gradient, a solid colour (any colour you like) or a blurred version of your own background. Choose a circle or square, add a white border, zoom and move until it is just right.',
      'The result is 1080 × 1080 pixels, the size WhatsApp, Instagram, LinkedIn, X and Google accept. A navy or studio-grey background suits LinkedIn and job portals; the bright gradients suit Instagram and WhatsApp. It all runs on your device with an open model (ORMBG, Apache-2.0).',
    ],
    steps: [
      { title: 'Drop a selfie', text: 'Face and shoulders, facing the camera, in good light.' },
      { title: 'Choose a style', text: 'Pick a background, circle or square, a border, and adjust zoom and position.' },
      { title: 'Download 1080 px', text: 'Save it as PNG or JPG and set it on any app.' },
    ],
    faqs: [
      { question: 'What size is the profile picture?', answer: '1080 × 1080 pixels. It is sharp on every app and small enough to upload quickly.' },
      { question: 'Which background is best for LinkedIn?', answer: 'A calm, plain one: navy, studio grey or white. Save the bright gradients for Instagram and WhatsApp.' },
      { question: 'Why does the circle version have transparent corners?', answer: 'So it looks round anywhere you place it. Apps crop to a circle anyway, so the square version works everywhere too.' },
    ],
  },
  {
    slug: 'image-upscaler', name: 'AI Image Upscaler', tagline: 'Double the size of small images without the blur.', category: 'On-device AI', kind: 'local', icon: 'ZoomIn', model: 'swin2sr',
    promise: 'Free 2× AI Upscale, No Upload', privacy: PRIVACY,
    description: 'Upscale images 2× free with AI that runs in your browser. Sharper edges and less JPEG blockiness than normal resizing. Compare before and after, download PNG or JPG.',
    keywords: ['image upscaler', 'AI image upscaler', 'upscale image', 'increase image resolution', 'enhance image quality', 'image enlarger', 'photo enhancer online free'],
    edge: [...ON_DEVICE, 'Before and after slider', 'Removes JPEG blockiness'],
    intro: [
      'Small images look soft and blocky when you simply enlarge them. This upscaler uses a super-resolution AI model (Swin2SR lightweight, Apache-2.0) that has learned how edges and textures should look, so it doubles the width and height while keeping lines crisp and cleaning up JPEG compression blocks.',
      'Drag the comparison slider to see the stretched original next to the AI result, then download a PNG or JPG. It works on photos, logos, illustrations and screenshots. It runs on your device, so even private images are safe. Images are fitted to 800 px before upscaling, so the result is up to 1600 px.',
    ],
    steps: [
      { title: 'Drop a small image', text: 'JPG, PNG or WebP. Small and slightly soft images gain the most.' },
      { title: 'Wait for the tiles', text: 'The image is processed in pieces; the bar shows progress.' },
      { title: 'Compare and download', text: 'Slide to compare, then save the 2× image as PNG or JPG.' },
    ],
    faqs: [
      { question: 'Can it fix a very blurry photo?', answer: 'Only partly. It sharpens edges and removes compression blocks, but it cannot recreate detail that the camera never captured, such as a face that is a blur of pixels.' },
      { question: 'How big can the result be?', answer: 'Up to 1600 pixels on the longest side. Bigger photos are first fitted to 800 pixels, because AI upscaling in a browser uses a lot of memory.' },
      { question: 'Why does it take a while?', answer: 'The image is processed in tiles by an AI model on your own device. Computers with a graphics chip are much faster than phones.' },
    ],
  },
  // ───────────────────────── Images to text
  {
    slug: 'image-to-text', name: 'Image to Text Converter', tagline: 'Copy the text from a photo, screenshot or scan.', category: 'On-device AI', kind: 'local', icon: 'ScanText', model: 'florence2',
    promise: 'Free OCR, No Upload', privacy: PRIVACY,
    description: 'Extract text from images free: photos of documents, screenshots, slides and signboards. AI OCR runs in your browser, keeps line breaks, and never uploads your image.',
    keywords: ['image to text', 'image to text converter', 'OCR online', 'extract text from image', 'photo to text', 'screenshot to text', 'picture to text converter'],
    edge: [...ON_DEVICE, 'Keeps line breaks', 'Paste a screenshot with Ctrl + V'],
    intro: [
      'Stop retyping text from screenshots and photos. Drop or paste an image and the AI reads every line, keeps the line breaks in reading order, and highlights where it found text on the picture so you can check it. Copy the result or download it as a text file.',
      'It uses Florence-2 (MIT licence), an open vision model from Microsoft, running inside your browser. That makes it safe for bank statements, IDs and work documents, because the image never leaves your device. It reads printed English and other Latin-alphabet languages and neat handwriting; it does not read Hindi or other Indian scripts yet. The model is a one-time download of about 230 MB (about 360 MB on computers with a capable graphics chip).',
    ],
    steps: [
      { title: 'Add an image', text: 'Drop a file, or copy a screenshot and press Ctrl + V on this page.' },
      { title: 'Let the AI read it', text: 'The first run downloads the model once; later images take seconds.' },
      { title: 'Copy the text', text: 'Fix anything in the box, then copy it or download a .txt file.' },
    ],
    faqs: [
      { question: 'Does it read Hindi?', answer: 'Not yet. This model reads English and other languages written in the Latin alphabet. For Hindi, Google Lens is currently the better choice.' },
      { question: 'Is it safe for documents like bank statements?', answer: 'Yes. The text is read on your own device, so the image is not uploaded anywhere.' },
      { question: 'How do I get the best result?', answer: 'Use a sharp, straight-on photo with good light, and crop to the text you need. Screenshots read almost perfectly.' },
    ],
  },
  {
    slug: 'image-caption-generator', name: 'Alt Text & Image Caption Generator', tagline: 'AI describes your image: alt text, caption and SEO file name.', category: 'On-device AI', kind: 'local', icon: 'ScanEye', model: 'florence2',
    promise: 'Free AI Alt Text, No Upload', privacy: PRIVACY,
    description: 'Generate alt text and image descriptions free with AI in your browser. Get short alt text, a detailed description, an SEO file name and the img tag. No upload.',
    keywords: ['alt text generator', 'image caption generator', 'image description generator', 'AI alt text', 'describe image AI', 'image SEO alt tag generator', 'photo caption generator'],
    edge: [...ON_DEVICE, 'Alt text under 125 characters', 'SEO file name and img tag'],
    intro: [
      'Good alt text helps blind readers and helps Google understand your images, but writing it for every picture is tedious. Drop an image and the AI writes a short alt text (kept under 125 characters, the length screen readers handle well), a detailed description, an SEO-friendly file name and a ready-to-paste HTML img tag.',
      'It is made for bloggers, shop owners and social media managers. The model, Florence-2 (MIT licence), runs in your browser, so product photos and unpublished images stay private. Descriptions are in English. Always add what the AI cannot know: a person\'s name, a brand or a product model.',
    ],
    steps: [
      { title: 'Add an image', text: 'Drop it, or paste a copied image with Ctrl + V.' },
      { title: 'Read the suggestions', text: 'Alt text first, then a detailed description a few seconds later.' },
      { title: 'Copy what you need', text: 'Edit in names and brands, then copy the alt text, file name or HTML.' },
    ],
    faqs: [
      { question: 'What makes good alt text?', answer: 'One short sentence that says what matters in the image for the page it is on. Skip "image of" (screen readers already say it) and add names or products the reader needs.' },
      { question: 'Does it recognise people or brands?', answer: 'No. It describes what it sees, such as "a man in a blue shirt holding a phone", but does not know who someone is or what a product is called.' },
      { question: 'Can I use it for Instagram captions?', answer: 'It gives you an accurate description to start from. For a catchy caption with hashtags, our Caption & Hashtag Writer is a better fit.' },
    ],
  },
  // ───────────────────────── Voice
  {
    slug: 'voice-to-text', name: 'Voice to Text Converter', tagline: 'Turn voice notes, audio and video into text, free.', category: 'On-device AI', kind: 'local', icon: 'AudioLines', model: 'whisper-base',
    promise: 'Free Audio to Text, No Upload', privacy: PRIVACY,
    description: 'Convert audio to text free with Whisper AI in your browser: WhatsApp voice notes, MP3, recordings and videos. English, Hindi and 20+ languages, or translate to English.',
    keywords: ['voice to text', 'audio to text converter', 'speech to text online', 'transcribe audio free', 'WhatsApp voice note to text', 'MP3 to text', 'Hindi audio to text'],
    edge: [...ON_DEVICE, 'WhatsApp voice notes work', 'Translate any language to English'],
    intro: [
      'Upload a voice note, lecture, interview or meeting recording, or record straight from your microphone, and get the words as text you can copy, edit and download. It understands WhatsApp voice notes (.opus), MP3, M4A, WAV and the audio inside MP4 videos, up to 60 minutes. Text appears part by part as it is transcribed.',
      'It uses OpenAI\'s Whisper speech model (base size, Apache-2.0 ONNX build), running entirely on your device after a one-time download of about 77 MB. English is the most accurate; Hindi works well for clear speech; other Indian languages are rougher with this small model. Tick "Translate to English" to hear Hindi or any other language and get English text.',
    ],
    steps: [
      { title: 'Choose the language', text: 'Pick the spoken language (faster and more accurate) or leave it on auto-detect.' },
      { title: 'Upload or record', text: 'Drop an audio or video file, or press record and speak.' },
      { title: 'Copy or download', text: 'Fix any word in the box, add timestamps if you need them, and copy or save a .txt.' },
    ],
    faqs: [
      { question: 'Can it convert WhatsApp voice notes to text?', answer: 'Yes. Save or share the voice note to your phone or computer as a file (.opus or .ogg) and drop it here.' },
      { question: 'Does it support Hindi?', answer: 'Yes, Hindi works well for clear speech. Choose Hindi as the spoken language for the best result, or tick Translate to get English text instead.' },
      { question: 'How long can the recording be?', answer: 'Up to 60 minutes. A 10-minute recording usually takes a few minutes on a laptop, longer on a phone.' },
      { question: 'Is my recording uploaded?', answer: 'No. The speech model runs in your browser, so the audio never leaves your device.' },
    ],
  },
  {
    slug: 'subtitle-generator', name: 'Subtitle Generator (SRT)', tagline: 'Auto subtitles for your video, as SRT or VTT.', category: 'On-device AI', kind: 'local', icon: 'Captions', model: 'whisper-base',
    promise: 'Free SRT Generator, No Upload', privacy: PRIVACY,
    description: 'Generate subtitles for videos free with Whisper AI in your browser. Download SRT or VTT for YouTube, Instagram and Premiere. Preview, fix words, no upload.',
    keywords: ['subtitle generator', 'SRT generator', 'auto subtitles', 'generate subtitles from video', 'caption generator for video', 'VTT file generator', 'YouTube subtitles generator'],
    edge: [...ON_DEVICE, 'Preview on your video', 'Edit lines before download'],
    intro: [
      'Most people watch reels and shorts on mute, so subtitles keep viewers watching. Drop a video and the AI listens, writes the words and times every line. Watch the subtitles play over your own video, click any line to fix a word, then download an SRT file (YouTube, Premiere Pro, CapCut, VLC) or a VTT file for websites.',
      'Lines are kept to two short rows of up to 42 characters, the length people can read comfortably. It uses Whisper (base size, Apache-2.0 ONNX build) on your device, so unreleased videos stay private. English is the most accurate; Hindi works for clear speech; tick Translate to make English subtitles for a Hindi video.',
    ],
    steps: [
      { title: 'Drop your video', text: 'MP4, MOV, WebM or an audio file, up to 60 minutes.' },
      { title: 'Check the subtitles', text: 'Play the preview and click any line to correct a word.' },
      { title: 'Download SRT or VTT', text: 'Upload the file to YouTube or import it into your editor.' },
    ],
    faqs: [
      { question: 'How do I add the SRT file to YouTube?', answer: 'In YouTube Studio open the video, choose Subtitles, Add language, then Upload file and pick "With timing". Select the .srt file.' },
      { question: 'Can I make English subtitles for a Hindi video?', answer: 'Yes. Choose Hindi as the spoken language and tick Translate to English before you drop the video.' },
      { question: 'Will it burn the subtitles into the video?', answer: 'No, it creates a separate subtitle file. Most editors (CapCut, Premiere, InShot) can burn it in when you export.' },
    ],
  },
  // ───────────────────────── Text
  {
    slug: 'text-summarizer', name: 'Text Summarizer', tagline: 'Shrink long articles and reports to the key points.', category: 'On-device AI', kind: 'local', icon: 'ScrollText', model: 'distilbart',
    promise: 'Free AI Summary, No Sign-in', privacy: PRIVACY,
    description: 'Summarise long text free with AI in your browser: articles, reports and notes. Pick short, medium or detailed, or bullet points. No sign-in, nothing uploaded.',
    keywords: ['text summarizer', 'summarize text', 'article summarizer', 'AI summarizer free', 'paragraph summarizer', 'summary generator', 'summarize article online'],
    edge: [...ON_DEVICE, 'Short, medium or detailed', 'Bullet points option'],
    intro: [
      'Paste an article, report, email thread or study notes and get a short summary of the main points. Choose how long it should be, or switch to bullet points for quick revision. Long texts (up to 6,000 words) are summarised section by section, so nothing important at the end is skipped.',
      'It uses DistilBART (Apache-2.0), a summarisation model trained on news articles, running on your device after a one-time download of about 285 MB. It works best on factual English prose; check numbers and names before sharing, as any AI summary can occasionally get a detail wrong. For Hindi or Hinglish text, use our Rewrite & Grammar Fixer instead.',
    ],
    steps: [
      { title: 'Paste your text', text: 'At least 60 words of English: articles, reports, notes.' },
      { title: 'Pick the length', text: 'Short, medium or detailed, as a paragraph or bullet points.' },
      { title: 'Copy the summary', text: 'See how much shorter it is, then copy it.' },
    ],
    faqs: [
      { question: 'How long can the text be?', answer: 'Up to 6,000 words at a time. Longer text is split into sections and each section is summarised.' },
      { question: 'Does it work for Hindi?', answer: 'No, this model reads English only. For Hindi or Hinglish, our Rewrite & Grammar Fixer can shorten text in 12 languages.' },
      { question: 'Is my text sent anywhere?', answer: 'No. The model runs in your browser, so the text stays on your device, which makes it safe for confidential documents.' },
    ],
  },
  {
    slug: 'sentiment-analyzer', name: 'Review Sentiment Analyzer', tagline: 'Sort reviews and comments into positive and negative.', category: 'On-device AI', kind: 'local', icon: 'SmilePlus', model: 'sst2',
    promise: 'Free AI Sentiment Analysis', privacy: PRIVACY,
    description: 'Analyse the sentiment of reviews, comments and survey answers free with AI in your browser. See positive vs negative share, filter, and download a CSV. No upload.',
    keywords: ['sentiment analysis', 'sentiment analyzer', 'review sentiment analysis', 'customer review analysis', 'comment sentiment checker', 'sentiment analysis tool free', 'positive negative text checker'],
    edge: [...ON_DEVICE, 'Up to 1,000 lines at once', 'CSV export'],
    intro: [
      'Paste customer reviews, survey answers, YouTube comments or support messages, one per line, and see in seconds how many are positive, negative or mixed. Filter to read only the complaints, and download everything as a CSV for Excel or Google Sheets. You can also load a .txt or .csv file.',
      'It uses DistilBERT fine-tuned on movie reviews (SST-2, Apache-2.0), running in your browser after a one-time download of about 68 MB, so customer data never leaves your device. The model only knows positive versus negative; lines where it is less than 75% sure are marked mixed. It reads English, and sarcasm or Hinglish can fool it.',
    ],
    steps: [
      { title: 'Paste reviews', text: 'One review or comment per line, or load a .txt or .csv file.' },
      { title: 'Analyse', text: 'The first run downloads the model once; 1,000 lines take under a minute.' },
      { title: 'Read and export', text: 'See the split, filter by mood, and download a CSV.' },
    ],
    faqs: [
      { question: 'Where can I get my reviews from?', answer: 'Export them from Google Business Profile, Amazon or Flipkart seller panels, Shopify apps or Google Forms responses, then paste the text column here.' },
      { question: 'How accurate is it?', answer: 'Around 90% on clear English reviews. It struggles with sarcasm, mixed opinions in one line, and Hinglish, so read the mixed and borderline lines yourself.' },
      { question: 'Is customer data uploaded?', answer: 'No. The analysis runs in your browser, so names and messages in your reviews stay on your device.' },
    ],
  },
];
