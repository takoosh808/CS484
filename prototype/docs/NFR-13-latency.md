# NFR-13: Response Times

**Requirement:** Guidance and alerts shall have measured latency and a recorded environment and test method. Numeric pass criteria require team approval.

**Pass criteria: none set.** These are measurements, not a pass or fail result.

## Results

Measured November 30, 2026.

| Message type | Output | Count | Median (ms) | 95th percentile (ms) | Maximum (ms) |
|--------------|--------|------:|------------:|---------------------:|-------------:|
| Guidance | Screen | 120 | 15.9 | 32.0 | 40.9 |
| Alert | Screen | 12 | 14.9 | 24.1 | 24.1 |
| Guidance | Speech | | | | Not measured |
| Alert | Speech | | | | Not measured |

**Speech was not measured.** The automated browser run reported no speech start times. Measure it by running the app in a normal browser with **Spoken output** on, as described below.

## Method

Time from a simulated event or button press to the second animation frame after the new message is shown. The second frame is used so that the new message has had a chance to be drawn, which means each value includes up to about two display frames of waiting.

The inputs were 12 repeats of one classroom trip, including one loss and recovery of location in each repeat. The alert samples are the location-loss messages only. Obstacle and fall alerts were not timed in this run. Inputs were sent by a script. Backend requests are not included.

## Environment

| Item | Value |
|------|-------|
| Computer | 12th Gen Intel Core i7-1250U, 12 logical processors |
| Operating system | Windows 11 Home, build 10.0.26200 |
| Browser | Headless Chrome 158 |
| Window | 1440 x 900 |
| App | Production build served from the same computer |

A headless browser does not draw to a real display, so times on a visible screen may differ. These results say nothing about a phone.

## Measure it again

1. Run the app and open it in Chrome or Edge.
2. Turn on **Spoken output** and use a few scenarios, including some alerts.
3. Open **Response times (test harness)** in Simulation controls.
4. Select **Download results**. The file records the browser, window size, method, and every sample.
