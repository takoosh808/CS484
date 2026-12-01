# Accessibility Review

A review of the Phase II desktop web prototype.

## Conclusion

**The full automated scan has not been completed on this version.** On the previous version, it found **no violations** on the screens checked. The manual screen reader test passed on an earlier version and **has not been run on this one**. **This does not show that THEIA meets WCAG 2.1 AA, or that it is accessible to blind and visually impaired people.** Automated tools find only some problems, no user testing with blind or visually impaired people was done, and nothing was tested on a phone.

See the [findings](#findings) for what remains open.

## Automated scan of the previous version

**These results do not cover the screens added or changed for WRS 2.0**, including Getting started, saved places, and the new start, arrival, and lost-location messages. A rescan of 114 screens was started for this version. It was stopped before finishing because the computer ran low on memory, and it produced no results.

| Item | Detail |
|------|--------|
| Tool | axe-core 4.14.1, rules tagged WCAG 2.0 and 2.1, levels A and AA |
| Screens | 99 distinct phone screens across all 13 scenarios, each reached by pressing real buttons. All 99 were reached |
| What counts as distinct | A different status, heading, set of choices, simulation label, or vibration or countdown presence. Scenarios have 962 steps; steps that look the same were checked once |
| Browser | Headless Chrome on Windows, 1440 x 900 |

Screens that appear only after particular saved data, such as some routine-suggestion results, were not part of the 99. The routine feature checks visit them, but axe was not run on them.

## Previous results across 99 screens

| Check | WCAG 2.1 | Result |
|-------|----------|--------|
| axe-core rules | Various, A and AA | No violations |
| Buttons, text boxes, lists, and expanders at least 24 x 24 CSS pixels (checkboxes not measured) | Not required by 2.1 AA; used as a minimum | None smaller |
| Phone button text with the reader's own text spacing | 1.4.12 | No clipped button text and no sideways scrolling. Other text was not checked for clipping |
| 320 CSS pixels wide | 1.4.10 | No sideways page scrolling and no clipped phone button text |

### Contrast results the tool could not decide

axe could not decide contrast on 64 screens. A follow-up on 17 screens covering all 13 scenarios showed that **every undecided item was a text label inside the floor-plan drawing** in the presenter's panel. Those labels are black on white by design and are not part of the phone app. The follow-up did not repeat all 64.

A separate calculation of text contrast on four screens, not including drawings, found a lowest ratio of 21:1. The patterned status strip is decoration behind a label on a solid background, and the state is also written in words.

## Other checks

The contrast, 320-pixel reflow, 200% zoom, keyboard, and control name checks in the browser suites were run again on this version and passed. They sample a few screens, not all of them. New button layouts were also checked at 1440 x 900 and 1366 x 700.

| Check | WCAG 2.1 | How | Result |
|-------|----------|-----|--------|
| Keyboard, core flow | 2.1.1 | Scripted key presses: choose a room, start, stop, restart | Passed. Other flows were not run by keyboard |
| Every control has a name | 4.1.2 | Accessibility tree on one screen, and axe on 99 | No unnamed controls |
| Zoom to 200% | 1.4.4 | Half-size window on three scenarios | No sideways scrolling. Clipping was not examined by eye |
| Time limit | 2.2.1 | The only timed choice is the fall alert | The user chooses the wait beforehand, including never sending. It cannot be extended once running |
| Moving content | 2.2.2 | Reading the styles | Vibration pulses end within 5 seconds and stop with reduced motion. The camera preview moves until stopped |
| Color use | 1.4.1 | Design | Black and white only. States are written in words |
| Trip with the network off | NFR-4 | Browser set offline after loading | The slide trip completed |

## Screen reader

The team lead reported that an earlier version passed the [T07 checklist](T07-screen-reader-check.md). The tester, screen reader, and browser versions were not recorded.

**A retest is required.** Since then, the first screen announces a position estimate, arrival offers to save the place, lost-location messages name the last known point, and spoken output starts off. T07 covers the classroom flow only. It does not cover setup, settings, help, the fall alert, routine suggestions, or the sensor panel.

## Findings

| ID | Finding | Effect | Status |
|----|---------|--------|--------|
| F1 | With **Spoken output** on, new phone messages are not announced to a screen reader. This avoids two voices at once | Someone who turns it on while using a screen reader gets no announcement or braille | **Changed:** spoken output now starts off, so messages are announced by default. The checkbox label says to leave it off with a screen reader |
| F8 | Someone without a screen reader hears nothing until **Spoken output** is turned on, and the checkbox is in the presenter panel, not on the phone | A blind user without a screen reader could not find it by ear. A real app would need this choice in its setup | Open |
| F9 | With **Hands-free listening**, the microphone may hear a screen reader or a nearby person | A single command word, such as a button name read aloud, could act. Sending and deleting still need it twice | Open: the app recommends headphones. Not tried with a real microphone |
| F2 | At 150% text, the settings preview needs the message area scrolled, mostly on short windows | The proposed changes are not all visible at once. All buttons stay visible | Open |
| F3 | At 1366 x 700, **More settings** with several unsaved changes needs a little message scrolling: about 8 pixels, or about 30 with voice on | Part of the message is hidden until scrolled | Open |
| F4 | In-app text stops at 150%. WCAG's 200% resize relies on browser zoom | Larger text needs zoom | Open |
| F5 | The chosen scenario is not kept in the page address | Reloading returns to the first scenario. This affects the presenter | Accepted for the prototype |
| F6 | **Reset demo** erases saved settings and history without asking | A presenter could erase demo data by mistake | Accepted: it is a presenter control, and the manual says what it does |
| F7 | Paused and straight-walking messages have no vibration pattern | They are given by sound and text only | Open: the WRS defines no pattern for them (NFR-3) |

### Fixed in earlier sprints

Buttons and messages cut off on short windows; labels covered by the floor-plan dot; phone buttons hidden below the fold; uneven or wrapped buttons.

## Not checked

- VoiceOver, TalkBack, or any phone.
- Testing with blind or visually impaired people, or with people who use switches, voice control, or magnifiers.
- Speech output quality, speed, and volume by an automated check. The team lead reported that voice input worked.
- Windows high contrast (forced colors) mode.
- A full keyboard-only pass through every scenario.
- Whether spoken wording and the order of information are easy to understand.
- Several WCAG criteria that need human judgment, such as meaningful sequence and consistent help.

## Recommended next steps

1. Run the full automated scan on this version.
2. Rerun T07 on this version, and record the screen reader and browser. Try hands-free listening with headphones.
3. Run T07-style checks on setup, help, settings, and the fall alert.
4. If at all possible, ask blind or low-vision users to try the main flows before relying on any accessibility claim.
