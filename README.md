
# THEIA — Indoor Navigation for Blind and Visually Impaired Users

**Cpt S 484 | Washington State University | Fall 2026**

**Team:** Ubuntu Bros

**Project Status:** Phase II — Requirements Modeling and Simulated Prototype

## Overview

**THEIA** is a proposed smartphone application designed to help blind and visually impaired (BVI) individuals navigate indoor environments safely and independently.

The application aims to provide accessible navigation assistance through voice instructions, audio feedback, vibration cues, and an interface designed for users with limited or no vision.

This repository contains the requirements engineering documentation, project planning materials, usage scenarios, and prototype work developed as part of the Cpt S 484 Software Requirements course at Washington State University.

> **Note:** Phase II refines the requirements with goal-oriented and object-oriented models and develops a simulated prototype. A real-world indoor navigation application is outside the scope of this project.

## What's New in Phase II

- **Vision Document:** Separates the long-term product vision from the first prototype release.
- **Revised WRS:** Adds KAOS goal, responsibility, obstacle, and object models, functional requirements FR-9 to FR-15, non-functional requirements NFR-7 to NFR-13, and demonstration tests T01 to T08.
- **Process Modeling:** Describes the team's requirements engineering process with an IDEF0 diagram.
- **Revised Project Plan:** Updates scope, roles, risks, and milestones for Phase II.
- **Safety Decisions:** Suspends turn-by-turn guidance when location is uncertain, requires consent before sharing information, and clearly labels simulated events.
- **Simulated Prototype:** A web application that presents THEIA as a mobile device on a desktop. It includes a phone simulator, presenter controls with a floor plan, an assumptions view, and a local test user. All four slide scenarios are playable with their possible problems: the classroom trip (with Room 40, Room 140, and Room 240 on floors 0 to 2, reached by elevator or stairs, with a floor choice along the way), the blocked hallway, the lost visitor with a simulated help request, and guidance settings that the user previews before saving. The WRS demonstration tests T01 to T08 are available as separate scenarios, with T07 as a manual screen reader check. A separate panel reports this computer's camera, microphone, motion sensor, and network status. A [requirement coverage table](prototype/docs/requirements-coverage.md) shows which of FR-1 to FR-15 and NFR-1 to NFR-13 are built, simulated, or different from the WRS wording. See [prototype/README.md](prototype/README.md) to run it.
- **Prototype Documentation:** Adds a [user manual](prototype/docs/user-manual.md), [demo script](prototype/docs/demo-script.md), [traceability table](prototype/docs/traceability.md), [accessibility review](prototype/docs/accessibility-review.md), and a [WRS alignment summary](prototype/docs/wrs-alignment.md).
- **WRS 2.0 Updates:** The prototype now announces a simulated position estimate, names the last known point when positioning is lost, saves places on request, offers setup with a guidance mode and optional support contacts, offers hands-free voice listening and an 8:45 routine alert, and starts with spoken output off for screen readers. The T07 screen reader check needs to be run again.

## Project Objectives

The primary goal of THEIA is to explore how accessible technology can improve indoor navigation for blind and visually impaired individuals.

Our project objectives include:

1. Identify challenges faced by BVI individuals when navigating indoor environments.
2. Analyze and document software requirements using a structured requirements engineering process.
3. Develop functional and non-functional requirements for the proposed application.
4. Design an accessible user interface that prioritizes non-visual interactions.
5. Create realistic usage scenarios demonstrating how THEIA could assist users.
6. Develop a simulated prototype illustrating the application's intended functionality.
7. Document design decisions, assumptions, requirements traceability, and project progress.

## Proposed Features

### Indoor Navigation

- Allow users to select and confirm indoor destinations.
- Provide spoken turn-by-turn navigation instructions.
- Allow users to repeat instructions or stop guidance.
- Offer an elevator or stairs choice for routes between floors.
- Communicate navigation status through audio feedback.

### Obstacle Awareness

- Demonstrate warnings for obstacles or blocked pathways.
- Pause guidance when a hallway is reported as blocked.
- Offer an alternative route, when one is known, for the user to accept or decline.

### Voice and Audio Accessibility

- Voice-based navigation instructions.
- Optional push-to-talk or hands-free voice commands, with a second confirmation before sending a help request or deleting saved data.
- Adjustable volume, instruction repetition, and speech speed.
- Spoken confirmation of user actions.
- Compatibility with screen readers as a design goal.

### Assistance Requests

- Allow users to request assistance from a selected support contact after confirming the request.
- Report whether a request is connecting, connected, or failed.
- Provide clear feedback when the user's location cannot be determined.
- Suspend turn-by-turn instructions when accurate directions cannot be provided.

### Offline Use, Privacy, and Safety

- Use a stored map and route when the network is unavailable, as long as location information remains reliable.
- Keep location sharing and routine tracking off unless the user turns them on.
- With routine tracking on, suggest a next destination from an imported schedule or repeated trips, without starting guidance.
- Let the user cancel a simulated possible-fall alert before any contact is attempted.
- Clearly label simulated events.

### Accessible User Interface

- Large, high-contrast text and buttons.
- Adjustable text size and vibration level.
- Minimal reliance on visual interaction.
- Audio and vibration feedback.
- Simple navigation controls.

**Important:** These are proposed features that the Phase II prototype demonstrates, mostly by simulation. None of them work as real navigation, detection, or emergency functions. See the [requirement coverage table](prototype/docs/requirements-coverage.md) for what really works in the prototype.

## Use Case Scenarios

The project explores four primary scenarios using AS-IS and TO-BE analysis.

### Scenario 1: Navigating to a Classroom

**AS-IS:** A visually impaired student is unsure when to turn on the way to class, turns too early, and hits a wall.

**TO-BE:** THEIA confirms the starting point and classroom destination and provides spoken instructions at each route decision. The student can repeat an instruction or stop guidance.

### Scenario 2: Encountering a Blocked Hallway

**AS-IS:** A student on a familiar route finds the hallway blocked by a maintenance cart and must ask someone for another way around.

**TO-BE:** THEIA warns the student and pauses guidance. If an alternative route is known, the student can accept or decline it. The blockage information is simulated.

### Scenario 3: Requesting Assistance

**AS-IS:** A visitor becomes lost inside a building and struggles to describe their location.

**TO-BE:** THEIA says the location is uncertain, pauses guidance, and lets the visitor confirm a request to a chosen support contact. It reports whether the request connects.

### Scenario 4: Adjusting Navigation Settings

**AS-IS:** A user finds spoken directions too quiet and repeated too often. A caretaker can help, but the user cannot easily check the changes.

**TO-BE:** THEIA reads the current settings and choices aloud. The user can preview changes, then save or cancel them. Necessary turns and hazard warnings are never removed.

The Phase II WRS also defines demonstration tests T01 to T08, covering floor changes, obstacle warnings, lost location, network loss, fall alert cancellation, failed assistance requests, screen reader use, and routine tracking.

## Project Deliverables

### Phase I

| Deliverable | Description |
|-------------|-------------|
| Project Management Plan | Defines project scope, schedule, risks, and responsibilities |
| WRS — Issues | Identifies and analyzes issues in the preliminary project definition |
| WRS — Improved Understanding | Documents problems, goals, objectives, and requirements |
| AS-IS / TO-BE Scenarios | Demonstrates current navigation challenges and proposed solutions |
| Prototype | Mock-up demonstrating the proposed user experience |
| User Manual | Instructions illustrating how users would interact with THEIA |
| Presentation | Recorded presentation explaining scenarios and requirements |
| AI Usage and Teamwork Report | Documents team contributions and any generative AI assistance |

### Phase II

| Deliverable | Description |
|-------------|-------------|
| Final Project Plan | Updates the schedule, responsibilities, dependencies, and risk controls |
| Process Specification | Models the team's requirements engineering process with IDEF0 and KAOS |
| Vision Document | Describes the product vision, stakeholder needs, boundaries, initial features, and risks |
| Product WRS | Revises issues, requirements, product models, and traceability |
| Prototype and Presentation | Demonstrates the scenarios in a running prototype, with a refined user manual |

## Development Methodology

THEIA follows an iterative requirements engineering process. The prototype is built in short agile sprints, each reviewed before the next begins.

### 1. Planning

- Review the preliminary project definition.
- Establish project goals and scope.
- Assign team responsibilities.
- Develop a project management plan.

### 2. Requirements Analysis

- Identify incomplete, ambiguous, inconsistent, redundant, or unsound requirements.
- Propose resolutions for identified issues.
- Document reasoning behind design decisions.

### 3. Requirements Specification and Modeling

- Define project problems and goals.
- Identify functional and non-functional requirements.
- Develop requirement specifications.
- Create goal-oriented and object-oriented models.
- Create traceability relationships between problems, goals, objectives, and requirements.

### 4. Prototype Development

- Build a simulated mobile interface.
- Demonstrate navigation interactions and failure cases.
- Incorporate accessibility considerations.
- Record assumptions and document expected user interactions.

### 5. Validation and Review

- Develop AS-IS and TO-BE scenarios.
- Review documentation for consistency.
- Evaluate the prototype against documented requirements.
- Prepare the final presentation and deliverables.

## Technologies and Tools

The following tools are used for the project:

| Tool | Purpose |
|------|---------|
| Git / GitHub | Version control and collaboration |
| Microsoft Word | Requirements documentation |
| Microsoft PowerPoint | Scenario and presentation slides |
| Zoom | Presentation recording |
| Canvas | Course submissions |
| KAOS Modeling Editor / Graphviz | Goal-oriented models |
| React, TypeScript, and Vite | Prototype interface |
| Node.js and Express | Local prototype backend with a test user |
| Geist Sans | Prototype typeface |
| Vitest | Automated prototype tests |

## Team Members

**Ubuntu Bros — Washington State University**

| Team Member | Responsibility |
|-------------|----------------|
| Jacob Atwood | Project Manager / Team Liaison and Requirements and Issue Analysis |
| Eniola Akinola | WRS and Traceability |
| David Acosta Leon | UX and Prototype |
| Jaydon Devictoria | Scenarios and Presentation |
| Travis Takushi | Configuration Management and Documentation |

All team members participate in reviewing requirements, validating project documentation, and contributing to project deliverables.

## Accessibility Considerations

Accessibility is a central objective of THEIA.

The proposed interface prioritizes:

- Non-visual interaction.
- Clear and understandable spoken instructions.
- Haptic feedback.
- Adjustable accessibility settings.
- High-contrast visual elements for users with low vision.
- Feedback when navigation information is unavailable or uncertain.

The prototype is intended to demonstrate accessible interactions. It runs in a desktop browser, shows vibration as an on-screen cue, and has not been validated with BVI users or as a working assistive navigation system.

## Safety and Limitations

THEIA is currently an academic prototype.

The project does not include:

- Real-time indoor positioning.
- Functional obstacle or fall detection.
- Operational emergency communication.
- Real-world navigation testing.
- Production-ready navigation capabilities.

The prototype simulates how these interactions could work in a future implementation. THEIA is not a certified medical device, makes no claim of HIPAA compliance, and is not a replacement for a cane, guide dog, or human assistance.

The application should not be relied upon for actual navigation or safety assistance in its current state.

## Future Development

The following work may be explored in subsequent phases:

- Refinement of requirements documentation.
- Improvement of the prototype.
- Further accessibility evaluation.
- Exploration of indoor positioning technologies.
- Development of real navigation functionality.
- Investigation of obstacle awareness capabilities.
- User testing with blind and visually impaired individuals.

## Academic Information

**Course:** Cpt S 484

**University:** Washington State University

**Semester:** Fall 2026

**Team:** Ubuntu Bros

THEIA is an academic software requirements engineering project intended to explore accessible indoor navigation solutions for blind and visually impaired individuals.
