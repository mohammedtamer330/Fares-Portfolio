// Everything on the site that does not come from Google Drive. Edit it here.
export const contact = {
  email: 'elsbaeyfares2@gmail.com',
  phone: '+201030788564',
  whatsapp: '201030788564',
  instagram: 'https://www.instagram.com/ffaarreesss___/', // personal
  instagramWork: 'https://www.instagram.com/fareeeeees.mp4/', // work, and where Sebaeyat is published
  linkedin: '', // add the full profile link and the icon appears by itself
};

export const developer = {
  name: 'Mohammed Tamer',
  email: 'mohammedtamer330@gmail.com',
  phone: '+201114425104',
  instagram: 'https://www.instagram.com/mohmmedtamer__/',
};

// The episodes the site was built with. Once an episodes file exists in Drive, that file is the list and this only fills its gaps.
// "code" is the last part of the Instagram link, "photo" the Drive id of the picture its cover was prepared from.
export const episodes = [
  { code: 'DhdF--iN9S9', title: '4XL', date: '2026-12-27', minutes: 20, photo: '1OhHFG9dO-b4WMHzCvkV7GHI_7rV4HE0Y' },
  { code: 'DhGGBc1i9My', title: 'النغاشه', date: '2026-12-18', minutes: 20, photo: '1SrwhiIts6NiFPpG5ykv5Gby4B8rJqBGA' },
  { code: 'Dg9pb_QIX0l', title: 'السكان الأصليين', part: 'Part 2', date: '2026-12-15', minutes: 20, photo: '1h6RCDVvPL7FqK_M2uWbemqsxDkSjS9ZG' },
  { code: 'Dg2rD6NIbuc', title: 'السكان الأصليين', part: 'Part 1', date: '2026-12-12', minutes: 20, photo: '1h6RCDVvPL7FqK_M2uWbemqsxDkSjS9ZG', cover: 'Dg9pb_QIX0l' },
  { code: 'DgiFbgLN_S9', title: 'معسله كوبي رايتر', date: '2026-12-04', minutes: 10 },
  { code: 'DgQRi0KNaQU', title: 'بودي والبادل', date: '2026-11-27', minutes: 5, photo: '1x1qFd-o2Smn5Ya-M9SvLZFpQcYg4IEBF' },
];

// The people under the show's title, from left to right. "episode" is the one they are in.
export const crowd = [
  { file: 'glasses', w: 662, h: 873 },
  { file: 'pair', w: 885, h: 873, episode: 'DhdF--iN9S9' },
  { file: 'host', w: 979, h: 993 },
  { file: 'hoodies', w: 625, h: 913, episode: 'DgQRi0KNaQU' },
  { file: 'curly', w: 670, h: 993, episode: 'Dg9pb_QIX0l' },
];

// Oldest first, dates and titles as they stand in the CV.
export const journey = [
  { from: 'Jan 2023', to: 'Jan 2025', place: 'Idea', role: 'Photography, video editing and social media specialist', note: 'Shot events and campaigns, edited the reels, wrote the captions and ran the pages.' },
  { from: 'Jan 2023', to: 'Jan 2025', place: 'AIESEC Egypt', role: 'Team leader, Membership Experience', note: 'Interviewed, recruited and led a team of more than seven. Also worked with Outgoing Global Volunteer.' },
  { from: 'Oct 2026', to: 'Now', place: 'Sawaqly', role: 'Videographer and director', note: 'Sawaqly Marketing Agency. Videography, filming and creative direction for commercial and branded content.', now: true },
  { from: 'Nov 2026', to: 'Now', place: 'سباعيات', role: 'Creator, producer and host', note: 'My own show: I develop it, film it, produce it and present it.', now: true },
  { from: 'Dec 2026', to: 'Now', place: 'AIESEC in Suez', role: 'VP Talent Management', note: 'Leading recruitment and talent for the local committee.', now: true },
];

// "clip" is the Drive id of the video that proves the skill, "stills" are two more frames of evidence, "enter" is how they come in.
export const skills = [
  { name: 'Videography', note: 'Reels, products, food, cars and events, shot on location.', clip: '1wVmxQQtMvguFcK047QixltJayB1KVK7t', stills: ['me/osmo', 'bts/1m6Osp_Udy-q6k7J-3VqL8p89tDxO-hw8'], enter: 'focus' },
  { name: 'Editing', note: 'Short-form cuts with captions, rhythm and a clean ending.', clip: '1vohAUzr-b1azCWo1riMIIfZT385XCTXC', stills: ['bts/1_TMe-BafKJlcm8o3Ffnzb-nlKl6mK0uz', 'work/1vohAUzr-b1azCWo1riMIIfZT385XCTXC-a'], enter: 'cut' },
  { name: 'Content', note: 'Planned around the campaign, the audience and what they already watch.', clip: '13pcF0N9RKtVsfKunBuXcmbRiAFv9Cgx8', stills: ['work/1rXXZjAr5KcJFWtk7rKOk56-2rhOHAkCM', 'work/1r03fqdVPxJYDnuCwL-c9hdCLUVrwBALP'], enter: 'stack' },
  { name: 'Directing', note: 'Turning a simple idea into a scene people remember.', clip: '1mSCODQEpYJyDFBDIcz-SkqEbaIfdCBuQ', stills: ['bts/19VKWKxnKtzRKR_Q9KOzu6PgUb_Iu0QYT', 'work/1mSCODQEpYJyDFBDIcz-SkqEbaIfdCBuQ-a'], enter: 'slate' },
  { name: 'Hosting', note: 'Unscripted, on the street, with a mic and a friend who has no idea what is coming.', clip: '1c8casSelquRG6oOnnHYxRbVRsbc4f1o6', stills: ['me/rig', 'covers/Dg9pb_QIX0l'], enter: 'bounce' },
];
