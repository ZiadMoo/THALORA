const supplied = time => 'assets/images/inside/' + encodeURIComponent('WhatsApp Image 2026-12-06 at ' + time + ' PM.jpeg');
const designed = name => 'assets/images/inside/generated/' + name + '.webp';
const roomServiceMenu = 'assets/images/inside/menu.jpeg';
export const portrait = key => key === 'dining' ? roomServiceMenu : 'assets/images/inside/mobile/' + key + '.webp';

export const interiors = {
  welcome: { src: supplied('8.14.26'), focus: .62 },
  reception: { src: supplied('8.14.25'), focus: .47 },
  bell: { src: designed('bell'), focus: .53 },
  language: { src: designed('language'), focus: .50 },
  housekeeping: { src: supplied('8.14.55'), focus: .65 },
  dining: { src: roomServiceMenu, focus: .50 },
  devices: { src: designed('device-controls'), focus: .53 },
  maintenance: { src: designed('maintenance'), focus: .51 },
  laundry: { src: designed('laundry-photo'), focus: .51 },
  theatre: { src: supplied('8.15.40'), focus: .5 },
  meditation: { src: 'assets/images/inside/meditation.jpeg', focus: .50 }
};
