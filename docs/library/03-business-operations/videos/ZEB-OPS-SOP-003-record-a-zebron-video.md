---
id: ZEB-OPS-SOP-003
title: "Record a Zebron in Action video"
application: Business operations
type: Standard operating procedure
version: 0.1
status: Draft
owner: Zebron platform team
approved_by:
approved_on:
created: 2026-12-25
last_reviewed:
next_review:
classification: Internal
language: en
---

# Record a Zebron in Action video

## 1. Purpose

Record, edit and export a video with OBS Studio (records the screen), CapCut (cuts, voice,
subtitles) and Canva (cards and pictures), without showing anything private or untrue.

## 2. What you need

- The approved script and the demo data ([ZEB-OPS-ENV-001](ZEB-OPS-ENV-001-video-demo-data.md)), loaded on staging.
- OBS Studio, CapCut and Canva; a headset or phone microphone; a quiet room with curtains or clothes in it.
- Three Chrome profiles: "Marie" and "Paul" for the website, and "Till", the only place where the till is opened. Change the person at the till between scenes, never on film.
- For the phone scenes: a phone, or Chrome's phone view.

## 3. Sizes

| For | Size | How |
| --- | --- | --- |
| Main video | 1920 × 1080, 30 frames a second | Browser in full screen (F11), zoom 110 to 125% so that text is readable on a phone |
| Phone video | 1080 × 1920 | Film a real phone's screen with its own recorder, do not cut it out of the computer video |
| Phone picture inside the main video | The same phone recording | Place it in a phone frame made in Canva |

## 4. Steps

| # | Step | Expected result | If not |
| --- | --- | --- | --- |
| 1 | Check that nobody else is testing on staging | It is free | Wait |
| 2 | **Rehearse the whole script once without recording.** Tick each scene | Each button and figure is as written | Correct the script. Drop a step that does not work |
| 3 | Clean the screen: Windows **Do not disturb**, close mail and chats, hide bookmarks, clear the browser's address suggestions | Nothing private can appear | Do it again |
| 4 | Sign in with each profile **before** recording. Do not let Chrome save the passwords | Marie and Paul see their own dashboard; the till shows Aïcha | |
| 5 | OBS: **Settings → Video**, 1920 × 1080 for both sizes, 30 FPS. **Output**: MKV, encoder of your graphics card if there is one, high quality. **Sources → Window Capture**, the browser only, never the whole screen | The preview shows only the browser | Choose the window again |
| 6 | Record each scene in its own file, with 3 seconds of stillness before and after. Move the pointer slowly; pause 2 seconds on each result | One file for each scene | Record that scene again only |
| 7 | OBS: **File → Remux Recordings** to MP4 | CapCut opens the files | |
| 8 | Record the voice separately, scene by scene, reading the script | Even volume, no echo | Move closer: about 15 cm from the microphone |
| 9 | Canva: opening card, closing card, portraits, problem pictures, the band of section 5. The same template for all videos | Same look everywhere | |
| 10 | CapCut: place the voice first, then cut the picture to it. Zoom in on the button being pressed. Speed up waiting time at most ×2 | The picture follows the voice | |
| 11 | CapCut: **automatic captions**, then read every line. Correct Zebron, FCFA, MoMo and names | No mistake | |
| 12 | Watch it once **without sound**, then once on a phone | It is understood both ways | Bigger text, fewer words |
| 13 | Go through section 7 with the owner, on the final file | A yes in writing | Correct and show it again |

This computer has 8 GB of memory: close everything else while recording and exporting.

## 5. The staging label

The staging website shows an orange label, **Staging: test data only**, at the bottom left. The staging till shows none. Viewers do not
need the word "staging", but they must know that the data is invented.

- **Do:** place a thin band over the bottom of the picture during every Zebron scene:
  *Demonstration. Fictional data.* / *Démonstration. Données fictives.* It covers the label
  and says the same thing.
- **Do:** record the browser in full screen, so that the address does not show.
- **Do not:** remove the label in the page or in the code, or record on zebron.org to avoid it.
- If the band would hide a button (for example on a phone), move the picture up a little
  inside the frame. Do not leave the band out.
- The description under the video says: "Filmed on a demonstration site. The people, shops and
  figures are fictional."

## 6. Sound, subtitles and export

**Music:** use a track whose licence allows business use, for example from the YouTube Audio
Library, and keep a note of its name and licence. Music offered inside CapCut, TikTok or Canva
is not always allowed on other sites or for a business: read its licence first. Keep it well
under the voice.

**Voice:** your own, or someone who agreed in writing. If the voice is made by a computer, say
so in the description, and never imitate a real person.

**Subtitles:** two lines at most, large, light on a dark background, above the band. English
subtitles on the English version, French on the French one. Also export the subtitle file
(SRT) for YouTube.

| Where | Shape and size | Length | Notes |
| --- | --- | --- | --- |
| YouTube | 16:9, 1920 × 1080 | Whole video | One video for each language, or one playlist for each. Upload the SRT |
| Facebook page | 16:9 whole video; 4:5, 1080 × 1350 for a short cut | 1 to 2 minutes is watched more | Subtitles in the picture: many people watch without sound |
| TikTok | 9:16, 1080 × 1920 | 30 to 60 seconds | Keep text away from the right edge and the bottom, where the buttons are |
| WhatsApp message | 16:9, 1280 × 720 | Up to 60 to 90 seconds | Aim for under 16 MB. For the whole video, send the YouTube link |
| WhatsApp status | 9:16, 1080 × 1920 | 30 to 60 seconds | Split longer cuts |

Export from CapCut: MP4, H.264, 30 frames a second; "recommended" quality, "higher" for
YouTube. The sites change their limits: look at them when you publish.

**File names:** `zebron-video-2-shop-en-16x9-v1.mp4`. Keep the recordings and the CapCut project
outside the code folder, with a copy on another disk. Never put videos in the code repository.

## 7. Check before publishing

- [ ] No password, email address, real name, real telephone number, browser tab or notification can be seen. Look at it paused, scene by scene.
- [ ] The band is on every Zebron scene.
- [ ] Nothing is said that the lists "What must not be said" forbid.
- [ ] No price is spoken; the address zebron.org/pricing opens and is right.
- [ ] The open points of [ZEB-OPS-STR-001](ZEB-OPS-STR-001-zebron-in-action-readiness.md), section 8, are settled (video 2).
- [ ] A French speaker checked the French version, an English speaker the English one.
- [ ] The Zebron owner said yes to the final file. Only then is it published.

## 8. When a page changes

Look for the page in the scripts of this folder. If a filmed step no longer exists or works
differently, take the video down or add a correction in its description the same week.

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-25 | Zebron platform team (written with Claude) | First draft |
