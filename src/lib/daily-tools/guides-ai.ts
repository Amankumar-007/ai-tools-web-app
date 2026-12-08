import type { ToolGuide } from './guides';

/**
 * Guides for the on-device AI tools. They describe what the open models really do on a device, including their limits
 * (languages, speed without a graphics chip, download size). Sizes match ml/models.ts.
 */
const HOW_IT_RUNS: ToolGuide['sections'][number] = {
  title: 'How it runs on your device',
  paragraphs: [
    'The first time you use the tool, your browser downloads the AI model from Hugging Face, the public library of open models, and keeps it in its cache. After that the model loads from your own device in seconds. Your file is processed by that model inside the browser tab, so it is never uploaded to our servers or anyone else\'s, and there is no daily limit because each use costs us nothing.',
    'On a computer with a capable graphics chip (most recent laptops in Chrome or Edge) the model runs on the GPU and is fast. Without one it runs on the processor, which works everywhere but takes longer, especially on phones. Keep the tab open while it works.',
  ],
};

export const GUIDES_AI: Record<string, ToolGuide> = {
  'background-remover': {
    heading: 'How to remove the background from a photo for free',
    see: ['profile-picture-maker', 'blur-background', 'passport-photo-maker', 'image-converter'],
    sections: [
      {
        title: 'What the AI does',
        paragraphs: [
          'A segmentation model looks at every pixel and decides how much of it belongs to the main subject, from 0 (background) to 255 (subject). That map, called a mask, keeps soft values along hair and fur, so edges blend instead of looking cut out with scissors. The tool then applies the mask to your full-resolution photo, which is why the result is as sharp as the original.',
          'The model is ORMBG (Apache-2.0 licence). It handles people, products, pets and objects. It is a one-time download of about 45 MB, or about 90 MB on computers where it runs on the graphics chip.',
        ],
      },
      {
        title: 'Getting a clean cut-out',
        paragraphs: ['A few habits make a big difference to the result, whatever tool you use:'],
        list: [
          'Shoot the subject against a plain, contrasting background where you can.',
          'Keep the whole subject in the frame: cropped hands or product corners stay cropped.',
          'Use good light; dark subjects on dark backgrounds are the hardest case.',
          'For e-commerce listings, choose White and download a JPG; for designs in Canva or PowerPoint, keep it transparent and download a PNG.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
  'blur-background': {
    heading: 'How to blur a photo background like portrait mode',
    see: ['background-remover', 'profile-picture-maker', 'image-upscaler', 'image-converter'],
    sections: [
      {
        title: 'Why portrait mode looks good',
        paragraphs: [
          'Expensive lenses blur everything that is not in focus, which pulls the eye to the subject and hides a cluttered room. Phones copy the effect in software by guessing depth. This tool does the same in your browser: an AI model separates the subject from the background, the background is blurred by the amount you choose, and the sharp subject is placed back on top.',
          'The strength slider is relative to the size of your photo, so the same setting looks alike on a small screenshot and a 12-megapixel camera photo. Around 10 to 15 gives a natural look; 30 and above looks like a wide-open DSLR lens.',
        ],
      },
      {
        title: 'Colour splash',
        paragraphs: [
          'Tick "Black and white background" to keep the subject in colour while the background turns grey. It works well for festival photos, products and dramatic portraits. Combine it with a light blur for a softer effect.',
          'Things very close to the subject, such as a chair the person is sitting on, may stay sharp because the model sees them as part of the subject. The model is ORMBG (Apache-2.0), shared with the Background Remover, so if you have used that tool the model is already cached.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
  'profile-picture-maker': {
    heading: 'How to make a professional profile picture (DP) free',
    see: ['background-remover', 'passport-photo-maker', 'linkedin-profile-optimizer', 'resume-builder'],
    sections: [
      {
        title: 'What makes a good profile picture',
        paragraphs: [
          'Your face should fill most of the circle, be well lit and look towards the camera. A plain background makes your face stand out at the tiny size apps show it. That is exactly what this tool sets up: the AI cuts you out of the original photo, finds where you are using the outline it detected, and centres you with your head near the top and shoulders at the bottom edge.',
          'Use the zoom and move sliders to adjust. Zoom in for a head-and-shoulders crop that reads well on WhatsApp; zoom out a little for LinkedIn, where a bit of shoulder looks more professional.',
        ],
      },
      {
        title: 'Choosing a background',
        paragraphs: ['Match the background to where the picture will be used:'],
        list: [
          'LinkedIn, Naukri and company directories: Navy, Studio grey or White.',
          'Instagram, WhatsApp and X: the Sunset, Ocean, Violet, Mint or Saffron gradients, or any brand colour with "Any".',
          'Blur: keeps your real surroundings but softens them, for a natural look.',
          'Add the white border to make the circle pop on dark app themes.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
  'image-upscaler': {
    heading: 'How AI image upscaling works, and when it helps',
    see: ['image-converter', 'background-remover', 'favicon-generator', 'youtube-thumbnail-downloader'],
    sections: [
      {
        title: 'Upscaling versus resizing',
        paragraphs: [
          'When you enlarge an image normally, the computer can only spread the existing pixels further apart and blend between them, so edges go soft and JPEG compression blocks get bigger. A super-resolution model has been trained on millions of pairs of small and large images, so it predicts what the missing pixels should look like: straight lines stay straight, text edges stay crisp and blocky artefacts are smoothed away.',
          'This tool uses Swin2SR lightweight (Apache-2.0), an 8 MB model that doubles the width and height. The image is processed in overlapping tiles of 256 pixels so that it fits in the memory of a phone or laptop, then the tiles are stitched together without visible seams.',
        ],
      },
      {
        title: 'Good uses',
        paragraphs: ['Upscaling helps most when the image is small but not badly blurred:'],
        list: [
          'Old logos and icons you only have at a small size.',
          'Screenshots and thumbnails you want to print or reuse larger.',
          'Product photos from WhatsApp, which compresses images heavily.',
          'It cannot add detail that was never captured, so a face that is just a few pixels will stay soft.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
  'image-to-text': {
    heading: 'How to copy text from an image (free OCR)',
    see: ['image-caption-generator', 'pdf-converter', 'text-toolkit', 'translator'],
    sections: [
      {
        title: 'How the text is read',
        paragraphs: [
          'Optical character recognition (OCR) turns a picture of text into real text you can copy. This tool uses Florence-2 (MIT licence), an open vision model that reads the image and returns each line of text with its position. The tool then sorts the lines top to bottom and left to right, groups words that sit on the same row, and keeps the line breaks, so a receipt or a slide comes out in a readable order. The orange boxes on your image show what was read.',
          'Florence-2 is the largest model in our tools: a one-time download of about 230 MB, or about 360 MB on computers where it runs on the graphics chip. With a graphics chip a dense screenshot takes around ten seconds; on a processor alone it can take a few minutes.',
        ],
      },
      {
        title: 'What it reads well, and what it does not',
        paragraphs: ['Know the limits before you rely on it for important documents:'],
        list: [
          'Best: screenshots, slides, printed pages, signboards and typed documents in English.',
          'Good: other languages in the Latin alphabet, and neat handwriting.',
          'Not supported yet: Hindi, Tamil and other Indian scripts.',
          'Tables come out as lines of text; check numbers before you paste them into a sheet.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
  'image-caption-generator': {
    heading: 'How to write alt text and image descriptions with AI',
    see: ['image-to-text', 'caption-writer', 'background-remover', 'image-converter'],
    sections: [
      {
        title: 'Why alt text matters',
        paragraphs: [
          'Alt text is the description in an image\'s HTML that screen readers read aloud to blind and low-vision visitors. Search engines also use it to understand what an image shows, which helps your pictures appear in Google Images. Good alt text is short, specific and describes what matters about the image on that page.',
          'The tool gives you four things at once: a short alt text kept under 125 characters, a longer description for captions or product pages, an SEO-friendly file name built from the main words, and a ready <img> tag. Phrases like "the image shows" are removed, because screen readers already announce that it is an image.',
        ],
      },
      {
        title: 'Make the AI text yours',
        paragraphs: ['The model, Florence-2 (MIT), describes what it sees, so add what only you know:'],
        list: [
          'Names of people, places and brands ("Priya presenting at Nasscom 2026", not "a woman speaking").',
          'The product model and colour name for shop listings.',
          'Skip alt text for purely decorative images; use an empty alt attribute instead.',
          'Keep the file name short and lowercase with hyphens, as the tool suggests.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
  'voice-to-text': {
    heading: 'How to convert voice notes and audio to text for free',
    see: ['subtitle-generator', 'text-summarizer', 'email-writer', 'translator'],
    sections: [
      {
        title: 'How the transcription works',
        paragraphs: [
          'The tool uses Whisper, the speech recognition model OpenAI released openly, in its base size (a one-time download of about 77 MB). Your audio is first decoded by the browser into plain sound at 16,000 samples a second. It is then cut into pieces of up to 30 seconds, choosing the quietest moment near each cut so that words are not split in half, and silent stretches are skipped. Each piece is transcribed in turn, which is why text appears part by part.',
          'Choosing the spoken language helps: Whisper does not have to guess, and the result is faster and more accurate. Tick "Translate to English" to turn speech in Hindi or another language straight into English text.',
        ],
      },
      {
        title: 'Tips for better accuracy',
        paragraphs: ['The base model is small enough to run on a phone, so clean audio matters:'],
        list: [
          'Record close to the microphone in a quiet room; fans and traffic hurt accuracy most.',
          'English is the strongest; Hindi is good for clear speech; other Indian languages are rough with this model size.',
          'Names and technical words may be misspelt: fix them in the text box before you copy.',
          'For meeting notes, paste the transcript into our Text Summarizer to get the key points.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
  'subtitle-generator': {
    heading: 'How to generate SRT subtitles for a video automatically',
    see: ['voice-to-text', 'youtube-title-generator', 'caption-writer', 'youtube-thumbnail-downloader'],
    sections: [
      {
        title: 'From speech to timed subtitles',
        paragraphs: [
          'The tool reads the audio track of your video in the browser and runs Whisper (base, about 77 MB once) on it. Whisper returns each sentence with the time it starts and ends. Long sentences are then split into subtitle-sized cues of up to 84 characters, timed by the length of each part, and each cue is broken into at most two balanced lines of 42 characters, the common limit for comfortable reading.',
          'You can play your video with the subtitles on top before downloading, and click any line to correct a word. Your edits go into both the SRT and VTT files.',
        ],
      },
      {
        title: 'SRT or VTT?',
        paragraphs: ['Both hold the same subtitles; pick the one your platform asks for:'],
        list: [
          'SRT: YouTube, Facebook, LinkedIn, Premiere Pro, DaVinci Resolve, CapCut desktop and VLC.',
          'VTT: web video players and HTML5 <track> elements.',
          'Instagram and TikTok do not accept subtitle files; import the SRT into CapCut or InShot and burn it into the video.',
          'English subtitles for a Hindi video: choose Hindi and tick Translate to English.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
  'text-summarizer': {
    heading: 'How AI text summarisation works',
    see: ['rewrite-fix', 'voice-to-text', 'email-writer', 'study-planner'],
    sections: [
      {
        title: 'Abstractive summaries',
        paragraphs: [
          'This tool writes a new, shorter text rather than only picking sentences out of yours. It uses DistilBART (Apache-2.0), a compact version of Facebook\'s BART model trained to summarise news articles. The model can read about 700 words at a time, so longer texts are split into sections at sentence boundaries, each section is summarised, and the parts are joined. Short, medium and detailed set how many words the model may write.',
          'Because it was trained on news, it is strongest on factual English prose: articles, reports, case studies and meeting transcripts. It is a one-time download of about 285 MB, the second largest of our models.',
        ],
      },
      {
        title: 'Using summaries well',
        paragraphs: ['A summary is a starting point, not a replacement for reading what matters:'],
        list: [
          'Check figures, dates and names against the original before you share the summary.',
          'Use bullet points for revision notes and the paragraph for emails and reports.',
          'Opinion pieces and fiction summarise less reliably than factual writing.',
          'For Hindi or Hinglish, use the Rewrite & Grammar Fixer, which works in 12 languages.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
  'sentiment-analyzer': {
    heading: 'How to analyse the sentiment of customer reviews',
    see: ['reply-assistant', 'text-summarizer', 'business-name-generator', 'invoice-generator'],
    sections: [
      {
        title: 'What sentiment analysis measures',
        paragraphs: [
          'Sentiment analysis estimates whether a piece of text is positive or negative. This tool uses DistilBERT fine-tuned on SST-2 (Apache-2.0), a classic English sentiment model, which gives each line a label and a confidence score. Lines the model is less than 75% sure about are shown as mixed or neutral, because a review like "good product, slow delivery" is genuinely both.',
          'The summary cards show the share of positive, negative and mixed lines, and you can filter to read only one group, for example every complaint, then download all results as a CSV that opens in Excel or Google Sheets. The model is a one-time download of about 68 MB.',
        ],
      },
      {
        title: 'Getting useful answers',
        paragraphs: ['Sentiment is most useful when you compare groups over time:'],
        list: [
          'Analyse this month\'s reviews and last month\'s separately and compare the negative share.',
          'Read the negative lines for recurring words such as delivery, size or refund.',
          'Keep one review per line; long multi-topic reviews blur the score.',
          'Sarcasm, emojis alone and Hinglish confuse the model, so treat those lines with care.',
        ],
      },
      HOW_IT_RUNS,
    ],
  },
};
