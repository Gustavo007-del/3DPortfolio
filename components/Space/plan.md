# Portfolio gallery improvement plan

Visitors entering the house should recognize it as Shijil’s portfolio, see the range of his work, and be able to open a relevant project without learning the camera controls. The gallery at `/` and `/space` shares this plan. The Island exhibit refers to the display inside the house. Its destination is the existing `/Nwisland` experience.

## First milestone — the entrance and Island wall

- [ ] **Feature three projects at the entrance.** Draw titles and destinations from `lib/portfolioData.ts`. Use a supplier row from Shopify, a field-workflow frame from Tex Fix, and a recognizable island silhouette as the three thumbnails. Label them “ML workflow”, “Mobile operations”, and “Interactive 3D”. Each opens its exhibit directly. Scrolling still starts the guided tour.
- [ ] **Compose the Island wall around its footage.** Set the camera framing, lettering position, and decorative print spacing together. Give the display one short outcome and one “Open project” action. On narrow screens, place the caption below the video and keep the action within reach.
- [ ] **Check the pilot before rolling it out.** On desktop and a portrait phone, enter from the first room, open each featured exhibit, return, and scroll onward. Capture the Island wall in both layouts. Its title, video, action, and navigation should each have clear space. Check keyboard focus and touch activation.

## Second milestone — the remaining exhibits and case studies

- [ ] Apply the wall treatment to the other eight exhibits. Adjust each camera pose against its actual wall width, nearby portraits, and doorway. Check the approach from both scroll directions.
- [ ] Add one documented engineering decision to each case study at `/projects/[slug]`. Describe the problem, the choice Shijil made, and its observable effect. Use the repo or an existing demo as evidence. Start with Shopify’s selective image pass and Movie Show Booking’s film–theater–screening relationships.
- [ ] **Check** that each wall opens the matching project and that its case study shows Shijil’s contribution, a relevant visual, and working project links.

## Third milestone — navigation and playback

- [ ] Replace the project dropdown with a thumbnail drawer. Highlight the current exhibit, support direct selection and copying its case-study link, and restore the previous exploration position when the visitor returns. Support Escape, keyboard selection, and focus restoration.
- [ ] Offer “Guided tour” and “Browse projects” at entry. Make the existing `/projects` index reachable through “All projects” while the 3D opening view loads.
- [ ] Play the visible, camera-facing demo. Pause it when it leaves view or the expanded player takes over. For reduced motion, show a still with an explicit play action.
- [ ] **Verify performance** on Intel UHD desktop graphics and a real phone. Record median and 95th-percentile frame times for the studio, first garden entry, and return trip. Repeat with a cold cache. Investigate any repeatable doorway hitch or sustained drop relative to the adjacent room.

## Release check

Walk the full route in both directions, jump between distant projects, open a shared case-study URL directly, and use the Island exit. Verify the project index remains accessible during loading and every exhibit is usable with touch, keyboard, and reduced motion.
