from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, PageBreak, Table, TableStyle, ListFlowable, ListItem

OUT = Path('output/pdf/Theslin_Sebastian_Resume_Specific_Questions.pdf')
OUT.parent.mkdir(parents=True, exist_ok=True)
W, H = A4
L = R = 18*mm
T = 18*mm
B = 17*mm

s = getSampleStyleSheet()
s.add(ParagraphStyle(name='TitleX', parent=s['Title'], fontName='Helvetica-Bold', fontSize=23, leading=28, alignment=TA_CENTER, textColor=colors.HexColor('#163B65'), spaceAfter=8))
s.add(ParagraphStyle(name='SubX', parent=s['Normal'], fontSize=10, leading=14, alignment=TA_CENTER, textColor=colors.HexColor('#40546A'), spaceAfter=7))
s.add(ParagraphStyle(name='SecX', parent=s['Heading1'], fontName='Helvetica-Bold', fontSize=16, leading=20, textColor=colors.HexColor('#163B65'), spaceBefore=8, spaceAfter=7, keepWithNext=True))
s.add(ParagraphStyle(name='QX', parent=s['Normal'], fontName='Helvetica-Bold', fontSize=9.2, leading=11.5, textColor=colors.HexColor('#17202A'), spaceBefore=5, spaceAfter=2, keepWithNext=True))
s.add(ParagraphStyle(name='AX', parent=s['Normal'], fontSize=8.9, leading=12, textColor=colors.HexColor('#263746'), leftIndent=6, spaceAfter=4))
s.add(ParagraphStyle(name='SmallX', parent=s['Normal'], fontSize=8, leading=10.5, textColor=colors.HexColor('#526273')))
s.add(ParagraphStyle(name='TipX', parent=s['Normal'], fontSize=9, leading=12, textColor=colors.HexColor('#173B2B'), backColor=colors.HexColor('#EAF6EF'), borderColor=colors.HexColor('#A9D7B9'), borderWidth=0.5, borderPadding=7, spaceBefore=5, spaceAfter=7))

def P(t, st='Normal'): return Paragraph(t, s[st])
def qa(q, a, e=None):
    z = [P('Q. ' + escape(q), 'QX'), P('<b>Say:</b> ' + a, 'AX')]
    if e: z.append(P('<b>Example / follow-up:</b> ' + e, 'AX'))
    return z
def bullets(items):
    return ListFlowable([ListItem(P(escape(x), 'AX'), leftIndent=12) for x in items], bulletType='bullet', leftIndent=14)

def footer(c, doc):
    c.saveState(); c.setStrokeColor(colors.HexColor('#D8E0E8')); c.line(L, 12*mm, W-R, 12*mm)
    c.setFont('Helvetica', 7.5); c.setFillColor(colors.HexColor('#667788'))
    c.drawString(L, 7.5*mm, 'Resume-Specific CDAC Interview Questions')
    c.drawRightString(W-R, 7.5*mm, f'Page {doc.page}'); c.restoreState()

st = [Spacer(1, 22*mm), P('Resume-Specific CDAC Interview Questions', 'TitleX'), P('Theslin Sebastian | Additional questions not covered in the earlier handbook', 'SubX'), Spacer(1, 6*mm)]
intro = Table([[P('<b>How to use this PDF</b><br/>These questions are derived from the resume: Tata Elxsi, telematics, HMI, CAN, C/C++, embedded systems, AI scheduling, Flutter, sensors and Machine Learning. Replace bracketed parts with your exact facts. Do not claim a detail you cannot explain.', 'AX')]], colWidths=[155*mm])
intro.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),colors.HexColor('#EEF5FB')),('BOX',(0,0),(-1,-1),0.8,colors.HexColor('#9BBBD5')),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),9),('BOTTOMPADDING',(0,0),(-1,-1),9)]))
st += [intro, Spacer(1, 7*mm), P('<b>Answer pattern:</b> start with the simple idea, explain what you personally did, then give one practical example or result.', 'TipX'), PageBreak()]

st += [P('1. Tata Elxsi and Automotive Experience', 'SecX')]
for q,a,e in [
('What does Tata Elxsi do in the automotive domain?', 'Tata Elxsi provides engineering and software solutions for areas such as connected vehicles, infotainment, embedded systems, ADAS and digital cockpit. In my role, I worked on telematics and HMI software for vehicle platforms.', 'Keep this answer limited to what you know; do not claim company-wide knowledge.'),
('What is telematics?', 'Telematics combines telecommunications and vehicle data. It allows a vehicle to collect, process and communicate information such as location, diagnostics, usage or status.', 'A telematics unit may send vehicle data to a cloud platform through a communication network.'),
('What is the difference between telematics and infotainment?', 'Telematics focuses more on vehicle connectivity, tracking, diagnostics and remote data. Infotainment focuses more on entertainment, navigation and user interaction inside the vehicle.', 'They can interact, but their main purposes are different.'),
('What is an ECU?', 'An Electronic Control Unit is an embedded computer that controls a specific vehicle function. It usually has a microcontroller, software, inputs and outputs.', 'An engine ECU can process sensor values and control engine-related actuators.'),
('What is a Display ECU?', 'A Display ECU controls the information shown on a vehicle display. It receives data, interprets it and updates the HMI while meeting timing and safety requirements.', 'It may show speed, warnings, temperature or diagnostic messages.'),
('What is the difference between a feature build and a defect fix?', 'A feature build adds or changes expected functionality. A defect fix corrects behaviour that does not match the requirement. Both need testing and regression checks.', 'A new warning screen is a feature; a warning appearing at the wrong speed is a defect.'),
('How did you validate a change in a vehicle application?', 'I first understood the requirement, reproduced the expected scenario, implemented the change, tested normal and boundary cases, checked logs or signals, and performed regression testing on related functions.', 'Mention the exact test tool or test environment only if you used it.'),
('What does “reducing recurring issues by 20-30%” mean?', 'It means I compared recurring issues across test cycles or tracked defect patterns and contributed fixes or validation improvements that reduced repeat occurrences. I would explain the measurement method honestly if asked.', 'Be ready to say the approximate period, baseline and how the comparison was made.'),
('How did you support more than five product variants?', 'I helped build a configuration tool so common settings could be managed systematically for different variants instead of repeating manual setup. I focused on correctness, validation and reducing setup effort.', 'Be ready to explain the input, output and validation rules of the tool.'),
('What is configuration management in an embedded project?', 'It means controlling settings, versions and variant-specific values so the correct configuration is built and tested for each product.', 'A different vehicle variant may enable different displays or CAN signals.'),
('What is a safety-critical mindset?', 'It means being careful about requirements, traceability, boundary cases, testing, review and evidence. A small software mistake can affect vehicle behaviour, so assumptions must be checked.', 'Do not say speed is more important than correctness in safety-related work.')]: st += qa(q,a,e)

st += [P('2. CAN Communication and Vehicle Networks', 'SecX')]
for q,a,e in [
('What is CAN?', 'CAN, or Controller Area Network, is a message-based communication protocol used by ECUs. It is robust, supports multiple nodes and uses message identifiers for arbitration.', 'Engine, chassis and display ECUs can exchange messages over the same bus.'),
('Why is CAN called message-based?', 'Nodes do not send messages to a particular device address. They put messages on the bus with an identifier, and nodes decide whether the message is relevant to them.', 'A display ECU listens for speed messages and uses them to update the screen.'),
('How does CAN arbitration work?', 'If multiple nodes transmit together, the message with the higher priority identifier wins without corrupting the bus. Lower-priority nodes wait and retry.', 'The identifier determines priority; the exact priority rule should be explained according to the CAN standard used.'),
('What is a CAN frame?', 'A CAN frame contains fields such as an identifier, control information, data and error-checking information. The exact format depends on the CAN version.', 'The data field carries encoded signals such as speed or temperature.'),
('What is a CAN signal?', 'A signal is a meaningful value encoded inside a CAN message using defined bits, length, byte order, scaling and offset.', 'A raw value can be converted to vehicle speed using a factor and offset from the signal definition.'),
('What is endianness in CAN signals?', 'Endianness describes the order in which multiple bytes represent a value. A mismatch can make the decoded value incorrect.', 'Always use the signal definition rather than guessing byte order.'),
('What happens if a CAN signal is missing?', 'The software should detect timeout or invalid data according to the requirement, keep a safe fallback or last-known state if allowed, and report a diagnostic condition.', 'A display might show unavailable instead of showing stale speed as if it were current.'),
('How did you analyse CAN signals?', 'I used the CAN Analyzer to observe frames, filter relevant identifiers, compare raw values with expected signals and check timing or missing messages. I correlated this with the application and display behaviour.', 'Mention one real issue you diagnosed if possible.'),
('What is a bus-off condition?', 'Bus-off is a CAN error state where a node disconnects itself from the bus after too many errors. Recovery depends on the system configuration and safety requirements.', 'The important point is to diagnose the cause instead of blindly restarting.'),
('CAN versus Ethernet in vehicles?', 'CAN is simple, robust and suited to many control messages with limited data rates. Automotive Ethernet supports much higher bandwidth and is useful for large data or modern vehicle networks.', 'The right choice depends on bandwidth, timing, cost and system requirements.')]: st += qa(q,a,e)

st += [P('3. Embedded C/C++ and HMI Follow-ups', 'SecX')]
for q,a,e in [
('Why are C and C++ common in embedded systems?', 'They provide low-level control, predictable performance and efficient memory use. C is simple and close to hardware; C++ can add abstraction and object-oriented structure when used carefully.', 'The trade-off is that memory and resource mistakes can be serious.'),
('What is volatile and why can it matter in embedded software?', 'volatile tells the compiler that a value can change outside the normal code flow, such as a hardware register or interrupt-updated variable. It prevents some unsafe optimizations, but it does not make access atomic or thread-safe.', 'A volatile variable may still need synchronization.'),
('What is an interrupt?', 'An interrupt is a signal that temporarily stops normal execution so the processor can handle an urgent event, then return to the previous work.', 'A timer or hardware input can trigger an interrupt.'),
('What should you avoid inside an interrupt service routine?', 'Avoid long loops, blocking calls, heavy allocation and slow operations. Keep the handler short, record the event and let normal code process it when possible.', 'Set a flag in the ISR and handle the work in the main task.'),
('What is a memory leak?', 'A memory leak happens when allocated memory is no longer needed but is not released or reclaimed. In a long-running embedded system, this can eventually cause failure.', 'Track ownership and free memory exactly once when using manual allocation.'),
('What is a dangling pointer?', 'It is a pointer that refers to memory that has already been freed or is no longer valid. Using it can cause unpredictable behaviour.', 'Set pointers to null after freeing when appropriate and manage ownership carefully.'),
('How would you debug a crash in a C++ application?', 'I would reproduce it, collect logs or a stack trace, identify the failing input or thread, inspect memory and object lifetime, isolate the smallest case, fix the root cause and add a regression test.', 'I would not hide the crash with a random null check without understanding the cause.'),
('How did you design a TFT display interface?', 'I considered the data to display, update frequency, readability, screen states, warning priority, input controls and performance. I validated that the display changed correctly when CAN data or user input changed.', 'Be ready to explain one screen or state transition.'),
('How do buttons and joysticks interact with an HMI?', 'The hardware input is read, debounced or filtered if needed, mapped to an action, and then used to change the HMI state or selection.', 'A joystick event can move focus while a button confirms a selection.'),
('What is debouncing?', 'Debouncing prevents one physical button press from being interpreted as many presses because the electrical signal can fluctuate briefly.', 'Software can ignore rapid repeated transitions within a small time window.'),
('What is a state machine and why is it useful for HMI?', 'A state machine models states, events and transitions. It makes screen behaviour easier to reason about and test.', 'A menu can have states like Home, Settings and Warning, with button events causing transitions.'),
('How would you make an HMI safe for a driver?', 'Show important information clearly, avoid unnecessary distraction, use consistent controls, prioritize warnings, handle missing data safely and test under realistic conditions.', 'The driver should not need to navigate many screens for a critical warning.')]: st += qa(q,a,e)

st += [P('4. Tools, Debugging and Engineering Process', 'SecX')]
for q,a,e in [
('How did you use Git or Git Extensions?', 'I used version control to create or update changes, review differences, commit meaningful work and collaborate without losing history. I would also resolve conflicts carefully and test after merging.', 'A commit should explain one logical change.'),
('How did you use Azure DevOps or VSTS?', 'I used it to track work items or defects, follow status, attach evidence and coordinate work with the team. The exact workflow depends on the project process.', 'Explain one ticket from problem report to closure.'),
('What is a good defect report?', 'It includes a clear title, environment or build, steps to reproduce, expected result, actual result, logs or screenshots, severity and reproducibility.', 'A developer should be able to reproduce the issue from the report.'),
('How did you use Serial Observer?', 'I used serial output or logs to observe runtime behaviour, correlate events with inputs and identify errors or timing issues.', 'Do not confuse serial logs with CAN frames; explain what each source showed.'),
('Why would WinSCP be used in an engineering workflow?', 'It can transfer files between systems using secure protocols. In a project, it may help move builds, logs or configuration files between a development machine and a target environment.', 'Follow the project access and security rules.'),
('How do you distinguish a software defect from a hardware or configuration issue?', 'I reproduce the issue, compare with a known-good build or setup, inspect inputs and signals, check logs, change one variable at a time and use evidence to isolate the layer.', 'A wrong display value may come from decoding, CAN data, configuration or UI logic.'),
('How do you perform regression testing?', 'I rerun tests for the changed feature and related features that could be affected. I compare results with the baseline and record evidence for failures.', 'A CAN parser change may require testing every screen using that signal.')]: st += qa(q,a,e)

st += [P('5. AI-Driven Labor Optimization Project', 'SecX')]
for q,a,e in [
('Explain your AI-driven labor optimization project end to end.', 'The system used historical sales and demand information to estimate staffing needs, then helped create schedules for kitchen and front-of-house teams. The goal was to align staff with customer flow and reduce unnecessary overtime.', 'Explain what part was prediction and what part was scheduling or optimization.'),
('What does “dynamic staff scheduling” mean?', 'It means schedules can adapt to expected demand or changing conditions instead of being fixed only once. The system balances required coverage with staff availability and constraints.', 'A busy dinner period may need more staff than a quiet afternoon.'),
('What data did your model need?', 'Typical inputs include time, day, historical sales, demand patterns, holidays, events and possibly staffing or availability information. I would confirm the exact fields used in my implementation.', 'Do not invent a dataset column if it was not in your project.'),
('What is sequential pattern forecasting?', 'It uses ordered historical observations to learn patterns over time and estimate future demand. The order matters because yesterday, last week or the previous time period can influence the forecast.', 'Sales may show a weekly pattern or a lunch-to-dinner pattern.'),
('How did you handle missing or abnormal data?', 'I first inspected how much data was missing and why. Depending on the feature, I could remove, impute or flag values, and I would investigate outliers instead of deleting them automatically.', 'A sudden sales spike may be a real event, not an error.'),
('How did you split the data for a time-based problem?', 'I would split chronologically so the model learns from the past and is tested on the future. Randomly mixing future data into training can create leakage.', 'Train on earlier weeks and test on later weeks.'),
('What is data leakage?', 'Data leakage happens when information unavailable at prediction time accidentally enters training or features, producing an unrealistically good result.', 'Using the actual next-day sales to predict that same next day is leakage.'),
('Which metric would you use for demand forecasting?', 'I would choose a suitable error metric such as MAE or RMSE and compare it with a simple baseline. MAE is easy to explain because it gives the average absolute error in the original unit.', 'If the average error is 12 meals, the business can understand the scale.'),
('How would you measure whether the project reduced overtime?', 'I would compare overtime before and after deployment while controlling for comparable periods, demand and staffing constraints. I would also check that service quality did not worsen.', 'One week of improvement is not enough to prove the system works.'),
('How would you handle an incorrect forecast?', 'I would show uncertainty or confidence where possible, allow a manager to adjust the schedule, log the correction and use it as feedback for future improvement.', 'The system should support the manager rather than hide uncertainty.'),
('Why not use a simple rule instead of ML?', 'A rule may work when demand is stable and relationships are simple. ML can help when there are many interacting patterns, but I would compare it against a simple baseline and choose the approach that gives reliable business value.', 'A more complex model is not automatically better.'),
('How would you deploy and monitor the model?', 'I would package the preprocessing and model consistently, validate inputs, expose a controlled prediction interface, monitor error and data drift, and retrain only through a reviewed process.', 'A model can degrade when customer behaviour changes.')]: st += qa(q,a,e)

st += [P('6. Women Safety and Wellness Flutter App', 'SecX')]
for q,a,e in [
('Explain the emergency-alert flow in your app.', 'The user triggers an emergency action, the app validates the action, obtains the required location or contact information, sends an alert through the chosen service and shows the status to the user.', 'Be ready to explain what happens if location or network access fails.'),
('How did live location sharing work?', 'The app obtained location updates with user permission and shared them with selected contacts through a backend or messaging mechanism. It needed controls for start, stop, accuracy, battery and privacy.', 'Explain the actual service or API you used, if asked.'),
('How would you prevent false emergency alerts?', 'Use confirmation or a short cancellation window where appropriate, provide clear feedback, allow trusted contacts to distinguish test from real alerts, and keep an audit or status history.', 'Do not add too many steps that delay a genuine emergency.'),
('How did you handle permissions in a mobile safety app?', 'Request only necessary permissions at the time they are needed, explain why, handle denial gracefully and avoid collecting data that the feature does not require.', 'Location should not be silently collected without consent.'),
('How would you protect a user’s location data?', 'Use secure transport, restrict access to trusted contacts, minimize retention, avoid exposing identifiers in logs and provide clear controls to stop sharing or delete data.', 'Location is sensitive personal data.'),
('What happens when the phone has no network?', 'The app should show the user the current status, retry safely when possible, use a fallback such as SMS only if designed and permitted, and avoid claiming that an alert was delivered when it was not.', 'Honest status is critical in a safety feature.'),
('How would you test this app?', 'I would test normal, denied-permission, no-network, low-battery, inaccurate-location, repeated-tap, background and interrupted-session scenarios on real devices where possible.', 'Safety features need failure-path testing, not only happy-path testing.')]: st += qa(q,a,e)

st += [P('7. External Vehicle Airbag and Sensor Project', 'SecX')]
for q,a,e in [
('Explain your external airbag system.', 'The system used ultrasonic sensors to detect an obstacle, a microcontroller to evaluate the condition, alerts to warn the user and a staged mechanism for deployment and shutdown after activation.', 'Explain the trigger condition only according to your actual design.'),
('Why use ultrasonic sensors?', 'Ultrasonic sensors estimate distance by sending a sound pulse and measuring the echo time. They can be useful for nearby obstacle detection at relatively low cost.', 'They can be affected by angle, surface and environmental conditions.'),
('What are the limitations of ultrasonic sensors?', 'They may have blind zones, limited range, sensitivity to surface shape or temperature, and noisy readings. A safety design should filter readings and define failure behaviour.', 'Never treat one noisy reading as absolute truth.'),
('How did you avoid false deployment?', 'Use validated thresholds, multiple readings, timing or persistence checks, sensor-health checks and a clear state machine. For a real safety product, extensive certification and testing would also be required.', 'Say that a student prototype is not the same as a production safety system.'),
('What is staged protection?', 'It means the system performs actions in defined phases, such as detection, warning, preparation, deployment and post-deployment shutdown, instead of one uncontrolled action.', 'Each state should have entry conditions and safe exit behaviour.'),
('Why is post-deployment shutdown needed?', 'It prevents repeated activation, protects components and puts the system into a known state after the one-time protective action.', 'The system should record that deployment occurred.'),
('How would you test a sensor-based safety system?', 'Start with unit tests and simulated sensor values, then hardware-in-the-loop tests, boundary conditions, noisy data, sensor failure, power interruption and physical tests in a controlled and safe environment.', 'Never test an explosive or dangerous mechanism casually.')]: st += qa(q,a,e)

st += [P('8. Education, Skills and Behavioural Follow-ups', 'SecX')]
for q,a,e in [
('Why did you pursue an Honors Degree in Machine Learning while working toward embedded software?', 'I wanted both software engineering fundamentals and a deeper understanding of data-driven methods. My projects show that I can apply ML while my professional experience shows embedded and automotive development.', 'Connect the two areas through practical engineering and problem solving.'),
('Your resume lists C, C++, Embedded C, Python, Java and SQL. Which is your strongest?', 'My strongest professional experience is in C/C++ and embedded application development. I have used Python and ML in projects and understand Java and SQL fundamentals. I would be honest about the depth of each skill.', 'Do not answer “expert in all”.'),
('How do you work in a multidisciplinary team?', 'I clarify interfaces and responsibilities, communicate assumptions, share evidence and respect domain expertise. When there is disagreement, I use requirements and tests to reach a decision.', 'Automotive work often involves software, hardware, testing and client teams.'),
('Tell us about a time you took leadership.', 'In [real situation], I noticed [problem], coordinated [people or tasks], tracked progress and helped deliver [result]. I learned that leadership also means communication and accountability.', 'Use a real college or work example.'),
('How do you handle client-specific tools you have never used before?', 'I first understand the purpose and expected workflow, read available documentation, observe a known-good example, try a small safe task and record what I learn. I ask focused questions when blocked.', 'This answer matches your use of proprietary client utilities.'),
('What is one resume claim you can prove with evidence?', 'I can demonstrate my contribution to [specific feature] using the code or workflow I worked on, the debugging evidence and the validation result. I can explain both what worked and what limitations remained.', 'Choose the strongest claim before the interview.'),
('What would your manager say you should improve?', 'They would likely say I should continue improving [specific technical or communication area]. I am working on it through [practice, documentation, feedback or training].', 'Choose a genuine but manageable improvement area.')]: st += qa(q,a,e)

st += [P('9. Questions Hidden Inside Resume Numbers and Words', 'SecX'), P('Interviewers often point to one phrase and ask “How exactly?” Prepare these answers from your real experience:', 'SmallX'), bullets([
'What were the five-plus product variants, and what changed between them?',
'How exactly did you calculate the 20-30% reduction in recurring issues?',
'Which three-plus modules did you support during the internship?',
'Which part of the configuration tool did you personally implement?',
'Which CAN identifiers or signal types did you work with?',
'What was the largest or most difficult defect you resolved?',
'What did “quality validation” include in your team?',
'Which client-specific tools did you use most often and why?',
'What was the exact ML model or forecasting method used in the scheduling project?',
'What were the inputs, output and evaluation metric of that model?',
'What backend or messaging service powered the Flutter safety app?',
'Which microcontroller and ultrasonic sensor did the airbag prototype use?',
'What was a limitation of each project?',
'Which project would you redesign today, and what would you change?'
]), P('<b>Final reminder:</b> The best answer is specific, honest and easy to verify. If a detail is not on the resume but you did it, explain it. If you did not do it, do not guess.', 'TipX')]

doc = BaseDocTemplate(str(OUT), pagesize=A4, rightMargin=R, leftMargin=L, topMargin=T, bottomMargin=B, title='Resume-Specific CDAC Interview Questions', author='OpenAI')
doc.addPageTemplates([PageTemplate(id='main', frames=[Frame(L, B, W-L-R, H-T-B, id='normal')], onPage=footer)])
doc.build(st)
print(OUT.resolve())
