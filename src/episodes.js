// Capy Club show registry: the one place to edit the episodes in "Watch the show".
//
// Episodes appear newest first. Each entry:
//   number      episode number
//   title       shown under the video
//   description one line about the story
//   length      shown on the page, e.g. '2 min'
//   video       H.264 .mp4, relative to src/. Keep each file under 50 MB (GitHub refuses anything over 100 MB).
//   poster      16:9 WebP shown before it plays, relative to src/
//   captions    English WebVTT captions, relative to src/
//
// The videos play from this site, with no outside player, so there are no ads or suggested videos.

export const episodes = [
  {
    number: 1,
    title: 'Welcome to Capy Club',
    description: 'A coconut knocks down the Capy Club sign. Who can fix it? Everybody!',
    length: '2 min',
    video: 'assets/episodes/episode-1.mp4',
    poster: 'assets/episodes/episode-1.webp',
    captions: 'assets/episodes/episode-1.en.vtt',
  },
];
