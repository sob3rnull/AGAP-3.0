#ifndef AGAP_FRET_H
#define AGAP_FRET_H

#include <stdint.h>

// Physical wiring from AGAP3.0.ino. Strings are indexed 0 = low E
// (guitar string 6) through 5 = high e (guitar string 1). Channel n uses D8+n.
namespace agap {

constexpr uint8_t FRET_STRINGS = 6;
constexpr uint8_t FRET_COUNT = 3;
constexpr uint8_t FRET_CHANNELS = 10;
constexpr uint8_t MAX_COILS = 6;

constexpr uint8_t CHANNEL_STRING[FRET_CHANNELS] = {5, 1, 4, 3, 1, 4, 2, 0, 0, 1};
constexpr uint8_t CHANNEL_FRET[FRET_CHANNELS] = {3, 3, 3, 2, 2, 2, 2, 2, 1, 1};
constexpr uint8_t CHANNEL_PIN[FRET_CHANNELS] = {8, 9, 10, 11, 12, 13, 14, 15, 16, 17};

inline int8_t fretChannel(uint8_t stringIdx, uint8_t fret) {
  if (stringIdx >= FRET_STRINGS || fret < 1 || fret > FRET_COUNT) return -1;
  for (uint8_t ch = 0; ch < FRET_CHANNELS; ch++)
    if (CHANNEL_STRING[ch] == stringIdx && CHANNEL_FRET[ch] == fret) return (int8_t)ch;
  return -1;
}

inline uint8_t channelString(uint8_t channel) { return CHANNEL_STRING[channel]; }
inline uint8_t channelFret(uint8_t channel) { return CHANNEL_FRET[channel]; }
inline uint8_t channelPin(uint8_t channel) { return CHANNEL_PIN[channel]; }

inline bool fretAvailable(uint8_t stringIdx, uint8_t fret) {
  return fret == 0 || fretChannel(stringIdx, fret) >= 0;
}

inline bool voicingFits(const int8_t fret[6]) {
  for (uint8_t s = 0; s < FRET_STRINGS; s++) {
    if (fret[s] < -1 || fret[s] > (int8_t)FRET_COUNT) return false;
    if (fret[s] > 0 && fretChannel(s, (uint8_t)fret[s]) < 0) return false;
  }
  return true;
}

inline uint8_t soundingMask(const int8_t fret[6]) {
  uint8_t m = 0;
  for (uint8_t s = 0; s < FRET_STRINGS; s++)
    if (fret[s] != -1) m |= (uint8_t)(1u << s);
  return m;
}

// Caller validates voicingFits first. No missing channel is cast to uint8_t.
inline uint8_t voicingChannels(const int8_t fret[6], uint8_t out[6]) {
  uint8_t n = 0;
  for (uint8_t s = 0; s < FRET_STRINGS; s++)
    if (fret[s] >= 1) {
      int8_t ch = fretChannel(s, (uint8_t)fret[s]);
      if (ch >= 0) out[n++] = (uint8_t)ch;
    }
  return n;
}

// Mega 2560 pin mapping: D8-9 PH5-6, D10-13 PB4-7,
// D14-15 PJ1-0, D16-17 PH1-0. Preserve every other bit on these ports.
constexpr uint8_t DRIVER_H_MASK = 0x63;
constexpr uint8_t DRIVER_B_MASK = 0xF0;
constexpr uint8_t DRIVER_J_MASK = 0x03;

struct PortBytes { uint8_t h, b, j; };

inline PortBytes splitMask(uint32_t m) {
  PortBytes p;
  p.h = (uint8_t)(((m & (1ul << 0)) ? (1u << 5) : 0) |
                  ((m & (1ul << 1)) ? (1u << 6) : 0) |
                  ((m & (1ul << 8)) ? (1u << 1) : 0) |
                  ((m & (1ul << 9)) ? (1u << 0) : 0));
  p.b = (uint8_t)(((m >> 2) & 0x0F) << 4);
  p.j = (uint8_t)(((m & (1ul << 6)) ? (1u << 1) : 0) |
                  ((m & (1ul << 7)) ? (1u << 0) : 0));
  return p;
}

}  // namespace agap

#endif  // AGAP_FRET_H
