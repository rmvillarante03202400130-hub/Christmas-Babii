/* ============================================================
   config.js — everything you customize lives in this file
   ------------------------------------------------------------
   • herName / yourName   → your two names
   • playlist             → songs that play in the background the whole
                            time (they loop, one after another)
   • gifts                → one message per gift, SMALLEST gift first and
                            BIGGEST gift last (put your most special
                            memory last!). Each gift can have its own
                            song that plays while that memory is open.
   • finale               → the Merry Christmas message at the very end

   Use {her} and {you} inside any text and they turn into the names.
   Photos go in assets/photos/ and songs go in assets/music/.
   ============================================================ */

const MUSIC  = 'assets/music/';
const PHOTOS = 'assets/photos/';

const CONFIG = {
  herName: "Babi",
  yourName: "Bebu",

  // Photos are shown normally (sharp, full colour).
  pixelPhotos: false,

  // Background music: plays automatically after she taps START.
  // Leave the list empty ([]) to use the built-in chiptune Christmas carols instead.
  // (If none of these files can be found, the carols play automatically.)
  playlist: [
    MUSIC + 'Labyu Langga.mp3',
    MUSIC + 'Maria Clara.mp3',
    MUSIC + 'Natataranta.mp3',
    MUSIC + 'Sexy Lady.mp3',
    MUSIC + 'To the Bone.mp3',
  ],

  // 7 gifts: smallest -> biggest. The last one is the biggest gift.
  // song / songTitle are optional. When a memory opens, the background
  // playlist pauses and this song plays; when she closes it, the playlist resumes.
  gifts: [
    { title: "Memory", img: PHOTOS + 'photo1.jpg',
      text: "Merry Christmas, my love; among all the blessings life has given me, you will always be the most beautiful gift I never knew I needed.",
      song: MUSIC + 'Tingin.mp3', songTitle: "Tingin" },

    { title: "Memory", img: PHOTOS + 'photo2.jpg',
      text: "May your heart bloom with happiness this Christmas, just as you've brought warmth and light into the little garden of mine.",
      song: MUSIC + 'Diwata.mp3', songTitle: "Diwata" },

    { title: "Memory", img: PHOTOS + 'photo3.jpg',
      text: "Merry Christmas, my dearest; if I could make a thousand wishes tonight, I'd still wish for more tomorrows with you.",
      song: MUSIC + 'Stuck_with_U.mp3', songTitle: "Stuck with U" },

    { title: "Memory", img: PHOTOS + 'photo4.jpg',
      text: "You are my answered prayer, my unexpected blessing, and the sweetest reason I have to be grateful this Christmas.",
      song: MUSIC + 'Shape of My Heart.mp3', songTitle: "Shape of My Heart" },

    { title: "Memory", img: PHOTOS + 'photo5.jpg',
      text: "May this Christmas remind you how deeply you are loved, how precious you are, and how much happiness I wish life would give you.",
      song: MUSIC + 'Love_Me_Like_You.mp3', songTitle: "Love Me Like You" },

    { title: "Memory", img: PHOTOS + 'photo6.jpg',
      text: "Merry Christmas, my babii; I may not have everything in this world, but having you beside me makes me feel like I have received it all. ❤️",
      song: MUSIC + 'I Wanna Be Yours.mp3', songTitle: "I Wanna Be Yours" },

    { title: "Memory", img: PHOTOS + 'photo7.jpg',
      text: "And above all, my love, I hope you never forget that you are cherished, appreciated, and loved—not only during Christmas, but in every ordinary day that follows; whatever tomorrow brings, I hope we continue choosing each other, growing together, and finding our way back to our little garden, where two different hearts can bloom while still being free to fly. Merry Christmas, my greatest blessing. ❤️",
      song: MUSIC + 'O Kay Saya - Seth Yuri.mp3', songTitle: "O Kay Saya - Seth Yuri" },
  ],

  finale: {
    title: "MERRY CHRISTMAS, {her}!",
    text: "Thank you for being my favorite part of this year.\nI love you. Here's to many more Christmases together.\n— {you}",
  },
};