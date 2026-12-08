from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, PageBreak,
    KeepTogether, Table, TableStyle, ListFlowable, ListItem
)
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.lib.utils import simpleSplit
from xml.sax.saxutils import escape
from pathlib import Path

OUT = Path('output/pdf/CDAC_Associate_Interview_Handbook.pdf')
OUT.parent.mkdir(parents=True, exist_ok=True)

PAGE_W, PAGE_H = A4
LEFT = 18 * mm
RIGHT = 18 * mm
TOP = 18 * mm
BOTTOM = 17 * mm

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='CoverTitle', parent=styles['Title'], fontName='Helvetica-Bold', fontSize=25, leading=31, alignment=TA_CENTER, textColor=colors.HexColor('#163B65'), spaceAfter=10))
styles.add(ParagraphStyle(name='CoverSub', parent=styles['Normal'], fontSize=12, leading=17, alignment=TA_CENTER, textColor=colors.HexColor('#40546A'), spaceAfter=8))
styles.add(ParagraphStyle(name='Section', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=17, leading=21, textColor=colors.HexColor('#163B65'), spaceBefore=8, spaceAfter=8, keepWithNext=True))
styles.add(ParagraphStyle(name='Subsection', parent=styles['Heading2'], fontName='Helvetica-Bold', fontSize=12, leading=15, textColor=colors.HexColor('#1F5A89'), spaceBefore=7, spaceAfter=4, keepWithNext=True))
styles.add(ParagraphStyle(name='Q', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=9.4, leading=12, textColor=colors.HexColor('#17202A'), spaceBefore=5, spaceAfter=2, keepWithNext=True))
styles.add(ParagraphStyle(name='A', parent=styles['Normal'], fontSize=9.2, leading=12.4, textColor=colors.HexColor('#263746'), leftIndent=6, spaceAfter=4))
styles.add(ParagraphStyle(name='Small', parent=styles['Normal'], fontSize=8, leading=10.5, textColor=colors.HexColor('#526273')))
styles.add(ParagraphStyle(name='Tip', parent=styles['Normal'], fontSize=9.2, leading=12.3, textColor=colors.HexColor('#173B2B'), backColor=colors.HexColor('#EAF6EF'), borderColor=colors.HexColor('#A9D7B9'), borderWidth=0.5, borderPadding=7, spaceBefore=5, spaceAfter=7))
styles.add(ParagraphStyle(name='CodeBlock', parent=styles['Code'], fontName='Courier', fontSize=8, leading=10.5, backColor=colors.HexColor('#F4F6F8'), borderColor=colors.HexColor('#D7DEE5'), borderWidth=0.5, borderPadding=6, leftIndent=8, rightIndent=8, spaceBefore=2, spaceAfter=5))

def P(text, style='Normal'):
    return Paragraph(text, styles[style])

def qa(question, answer, example=None):
    out = [P('Q. ' + escape(question), 'Q'), P('<b>Say:</b> ' + answer, 'A')]
    if example:
        out.append(P('<b>Example:</b> ' + example, 'A'))
    return out

def bullets(items):
    return ListFlowable([ListItem(P(escape(x), 'A'), leftIndent=12) for x in items], bulletType='bullet', start='circle', leftIndent=14)

def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor('#D8E0E8'))
    canvas.line(LEFT, 12 * mm, PAGE_W - RIGHT, 12 * mm)
    canvas.setFont('Helvetica', 7.5)
    canvas.setFillColor(colors.HexColor('#667788'))
    canvas.drawString(LEFT, 7.5 * mm, 'CDAC Associate Interview Handbook')
    canvas.drawRightString(PAGE_W - RIGHT, 7.5 * mm, f'Page {doc.page}')
    canvas.restoreState()

story = []

# Cover
story += [Spacer(1, 25*mm), P('CDAC Associate Interview', 'CoverTitle'), P('Beginner-Friendly Questions, Short Answers and Examples', 'CoverSub'), Spacer(1, 8*mm)]
box = Table([[P('<b>How to use this PDF</b><br/>Read the bold question, say the short answer aloud, then remember the example. Do not try to memorize every sentence word-for-word. Understand the idea and speak naturally.', 'A')]], colWidths=[155*mm])
box.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),colors.HexColor('#EEF5FB')),('BOX',(0,0),(-1,-1),0.8,colors.HexColor('#9BBBD5')),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),9),('BOTTOMPADDING',(0,0),(-1,-1),9)]))
story += [box, Spacer(1, 9*mm), P('<b>Important:</b> CDAC interviews vary by centre, project and resume. Prepare every technology written on your resume. If you do not know an answer, say what you know clearly and be honest.', 'Tip'), Spacer(1, 4*mm), P('Prepared for last-minute interview revision', 'CoverSub'), PageBreak()]

story += [P('1. Opening and Resume Questions', 'Section'), P('These are very likely. Keep your answers short, confident and connected to your real experience.', 'Small')]
for q,a,e in [
('Tell us about yourself.', 'I am a [degree] graduate with interest in [domain]. I have worked with [two or three skills]. My main project was [project], where I contributed to [your contribution]. I am now looking for an opportunity to apply my basics, learn quickly and contribute to CDAC projects.', 'Keep this answer around 60 seconds.'),
('Explain your project in simple words.', 'My project solves [problem] for [users]. The main flow is: input comes in, the system processes it using [technology], and it produces [result]. I worked mainly on [specific part].', 'For a booking app: the user selects a movie, the backend checks seat availability, and the database stores the booking.'),
('What exactly was your contribution?', 'I personally worked on [module]. I designed or implemented [specific feature], tested it using [method], and fixed [one problem]. I can explain the code and decisions in detail.', 'Do not claim the entire team project as your personal work.'),
('Why did you choose this technology?', 'I chose it because it matched the project need. For example, I used Python because it has useful libraries and lets me build the feature quickly. I also understand its limitations.', 'Mention one benefit and one limitation.'),
('What was the hardest problem in your project?', 'The hardest problem was [problem]. I first reproduced it, checked the possible causes, tried [solution], and tested the result. The final improvement was [result].', 'A good answer shows your thinking, not only the final result.'),
('How would you improve your project?', 'I would improve validation, security, error handling and performance. If usage increased, I would add indexing, caching, pagination and monitoring where needed.', 'Do not say only “I would change the UI”.'),
('Explain every skill on your resume.', 'I can explain the skills I have listed. For each one, I will briefly describe where I used it and what I learned.', 'Remove skills you cannot defend before the interview.'),
('Why do you want to join CDAC?', 'CDAC works on applied research and important technology projects. I want an environment where I can strengthen my fundamentals, work on meaningful systems and learn from experienced teams.', 'Add one project or domain from the centre mentioned in your call letter.'),
('Are you comfortable with relocation and a project contract?', 'Yes. I understand that CDAC work can depend on the centre and project requirement. I am comfortable relocating and working in a project-based role.', 'Only say this if it is genuinely acceptable to you.'),
('Why should we select you?', 'I have clear fundamentals, I learn quickly and I take ownership of my work. I may be at the beginning of my career, but I can explain my project honestly and I am ready to learn the tools required for the role.', 'Avoid saying “I am the best candidate”.')]: story += qa(q,a,e)

story += [P('2. Programming and DSA', 'Section'), P('When coding, first explain the approach, then code, then give time and space complexity.', 'Tip')]
for q,a,e in [
('What is an algorithm?', 'An algorithm is a clear step-by-step method to solve a problem.', 'Finding the largest number: start with the first number, compare each next number, and keep the largest.'),
('What is time complexity?', 'Time complexity tells us how the running time grows when the input becomes larger.', 'One loop over n items is usually O(n). Binary search is O(log n).'),
('What is recursion?', 'Recursion is when a function calls itself on a smaller version of the same problem. It must have a base condition.', 'Factorial: factorial(n) = n * factorial(n-1), with factorial(0) = 1.'),
('Array versus linked list?', 'An array stores items next to each other and gives fast index access. A linked list stores nodes connected by links and is easier to insert into when the position is known.', 'Array access is O(1); finding a linked-list position is usually O(n).'),
('What is a stack?', 'A stack follows LIFO: last in, first out.', 'The last plate placed on a stack is the first plate removed. Function calls use a call stack.'),
('What is a queue?', 'A queue follows FIFO: first in, first out.', 'People in a line are served in arrival order.'),
('What is a hash table?', 'A hash table stores key-value pairs using a hash function. It gives fast average lookup, usually O(1).', 'Dictionary["name"] returns the value stored for the key name.'),
('Binary tree versus binary search tree?', 'A binary tree can have up to two children without an ordering rule. In a binary search tree, smaller values are on the left and larger values on the right.', 'Searching can be fast in a balanced BST.'),
('How do you reverse a linked list?', 'I keep three pointers: previous, current and next. I save next, reverse current.next, move previous and current forward, and finally return previous.', 'Time is O(n) and extra space is O(1).'),
('How do you solve Two Sum?', 'I scan the array and store numbers already seen in a hash map. For each number x, I check whether target - x is already present.', 'This reduces the usual O(n squared) approach to average O(n).'),
('How do you check a palindrome?', 'I compare characters from the beginning and end while moving towards the centre. If every pair matches, it is a palindrome.', '“level” is a palindrome.'),
('How do you remove duplicate characters?', 'I keep a set of characters already seen and append a character only the first time it appears.', '“banana” becomes “ban” if order is preserved.')]: story += qa(q,a,e)

story += [P('3. OOP and Core Programming', 'Section')]
for q,a,e in [
('What is OOP?', 'Object-oriented programming organizes code around objects that contain data and behaviour.', 'A BankAccount object can contain balance data and a withdraw method.'),
('Explain the four pillars of OOP.', 'Encapsulation keeps data and methods together; abstraction hides unnecessary details; inheritance reuses behaviour; polymorphism lets the same interface behave differently.', 'A Shape interface can have different draw methods for Circle and Rectangle.'),
('Overloading versus overriding?', 'Overloading means same method name with different parameters in the same class. Overriding means a child class provides its own version of a parent method.', 'print(int) and print(String) are overloaded methods.'),
('What is an interface?', 'An interface defines a contract. A class that implements it agrees to provide the required methods.', 'A Payment interface can be implemented by CardPayment and UpiPayment.'),
('What is exception handling?', 'It is a way to handle unexpected situations without crashing the whole program.', 'If a file is missing, catch the error and show a useful message.'),
('Stack memory versus heap memory?', 'Stack memory stores method calls and local variables. Heap memory stores objects created during program execution.', 'A local integer may be on the stack; a newly created object is generally on the heap.'),
('What is multithreading?', 'Multithreading allows multiple execution paths to run within a process. It can improve responsiveness, but shared data must be synchronized.', 'A web server can handle multiple client requests using threads.'),
('What is a race condition?', 'A race condition happens when the result depends on the timing of threads accessing shared data.', 'Two threads incrementing the same counter can lose an update.')]: story += qa(q,a,e)

story += [P('4. DBMS and SQL', 'Section')]
for q,a,e in [
('What is a primary key?', 'A primary key uniquely identifies each row in a table. It cannot be null.', 'student_id can uniquely identify every student.'),
('What is a foreign key?', 'A foreign key connects one table to another by referring to a key in the other table.', 'orders.customer_id can refer to customers.id.'),
('What is normalization?', 'Normalization organizes data to reduce duplication and update problems.', 'Instead of repeating a customer address in every order, store the customer once and refer to the customer ID.'),
('What are joins?', 'Joins combine related rows from tables. INNER JOIN returns matching rows; LEFT JOIN keeps every row from the left table and matching rows from the right.', 'Join employees with departments using department_id.'),
('WHERE versus HAVING?', 'WHERE filters rows before grouping. HAVING filters groups after GROUP BY.', 'WHERE salary > 50000 filters employees; HAVING COUNT(*) > 5 filters departments.'),
('DELETE, TRUNCATE and DROP?', 'DELETE removes selected rows and can use a condition. TRUNCATE removes all rows quickly. DROP removes the table structure itself.', 'Use DELETE when you need a WHERE condition.'),
('What is an index?', 'An index is an extra data structure that makes searching faster, but it uses storage and can slow inserts or updates.', 'Index an often-searched email column.'),
('What are ACID properties?', 'Atomicity means all or nothing; consistency keeps valid data; isolation separates transactions; durability keeps committed data.', 'A bank transfer should not debit one account without crediting the other.'),
('Second-highest salary query?', 'I can find the maximum salary below the overall maximum.', '<font name="Courier">SELECT MAX(salary) FROM employees WHERE salary &lt; (SELECT MAX(salary) FROM employees);</font>'),
('Find students scoring below 50 in English.', 'I filter the table using a WHERE condition.', '<font name="Courier">SELECT * FROM student WHERE english_marks &lt; 50;</font>'),
('SQL versus NoSQL?', 'SQL databases use structured tables and are strong for relationships and transactions. NoSQL databases use flexible models and can scale easily for some use cases.', 'Use SQL for banking transactions; a document database may suit flexible product data.')]: story += qa(q,a,e)

story += [P('5. Operating Systems', 'Section')]
for q,a,e in [
('Process versus thread?', 'A process is an independent running program with its own memory. A thread is a smaller execution unit inside a process and shares process memory.', 'A browser can be one process with multiple threads.'),
('What is a deadlock?', 'Deadlock is a situation where processes wait forever for resources held by one another.', 'Process A holds the printer and waits for the scanner; Process B holds the scanner and waits for the printer.'),
('What is a mutex?', 'A mutex is a lock that allows only one thread at a time to enter a critical section.', 'Use a mutex when updating a shared counter.'),
('What is a semaphore?', 'A semaphore is a counter used to control access to a limited number of resources.', 'A parking lot with ten spaces can use a semaphore initialized to ten.'),
('What is virtual memory?', 'Virtual memory lets a system use disk space as an extension of RAM when memory is limited.', 'It helps run larger programs, but disk is slower than RAM.'),
('What is a context switch?', 'A context switch saves the state of one running process or thread and loads another.', 'The operating system switches between applications so they appear to run together.')]: story += qa(q,a,e)

story += [P('6. Computer Networks and Web', 'Section')]
for q,a,e in [
('Explain the OSI model.', 'The seven layers are Physical, Data Link, Network, Transport, Session, Presentation and Application. It helps us understand where network work happens.', 'IP is mainly at the Network layer; TCP is at the Transport layer.'),
('TCP versus UDP?', 'TCP is reliable and connection-oriented. UDP is faster and connectionless but does not guarantee delivery.', 'TCP suits file downloads; UDP can suit live voice or video.'),
('What happens when you enter a URL?', 'The browser finds the server IP using DNS, opens a connection, sends an HTTP request, receives the response, and renders the page.', 'For HTTPS, encryption is negotiated as part of the secure connection.'),
('What is DNS?', 'DNS translates a domain name into an IP address.', 'It translates example.com into the server address.'),
('HTTP versus HTTPS?', 'HTTPS is HTTP protected by TLS encryption and certificate verification.', 'HTTPS prevents people on the network from easily reading or changing the data.'),
('What is REST?', 'REST is a style for designing web services around resources and standard HTTP methods.', 'GET /users reads users; POST /users creates one.'),
('Authentication versus authorization?', 'Authentication checks who you are. Authorization checks what you are allowed to do.', 'Login is authentication; admin-only access is authorization.'),
('What is CORS?', 'CORS is a browser security mechanism that controls whether one origin can call another origin.', 'A frontend at one domain may need server permission to call an API at another domain.'),
('What is XSS?', 'Cross-site scripting happens when an attacker injects script into a page viewed by other users.', 'Prevent it by escaping output, validating input and using secure browser policies.'),
('What is SQL injection?', 'SQL injection happens when untrusted input changes a database query.', 'Use parameterized queries instead of joining raw user input into SQL.')]: story += qa(q,a,e)

story += [P('7. Java, Python, Web and ML Follow-ups', 'Section'), P('Only study the subsection that matches your resume or job description.', 'Small')]
for q,a,e in [
('What are JVM, JRE and JDK?', 'JVM runs Java bytecode. JRE contains the JVM and libraries needed to run Java. JDK contains the JRE plus development tools.', 'Developers need the JDK; end users mainly need a runtime.'),
('ArrayList versus LinkedList?', 'ArrayList is usually better for fast index access. LinkedList can be useful for insertions or deletions when the node position is already known.', 'Choosing depends on the operations used most often.'),
('What is dependency injection?', 'Dependency injection gives an object the dependencies it needs instead of making the object create them itself.', 'A service receives a repository through its constructor.'),
('Python list, tuple, set and dictionary?', 'A list is ordered and changeable; a tuple is ordered and usually immutable; a set stores unique values; a dictionary stores key-value pairs.', 'Use a set to remove duplicates.'),
('What is supervised learning?', 'A model learns from labelled examples where the correct answer is already known.', 'Predicting house price from past labelled house data.'),
('Classification versus regression?', 'Classification predicts a category. Regression predicts a number.', 'Spam/not spam is classification; price prediction is regression.'),
('Overfitting versus underfitting?', 'Overfitting memorizes training data and performs poorly on new data. Underfitting is too simple to learn the pattern.', 'Use validation, regularization and suitable model complexity.'),
('Precision versus recall?', 'Precision asks: of predicted positives, how many were correct? Recall asks: of actual positives, how many did we find?', 'For disease screening, missing a real case may make recall especially important.'),
('What is logistic regression?', 'It is a classification algorithm that uses a sigmoid function to convert a score into a probability between zero and one.', 'If probability is above a threshold, classify as positive.'),
('What are React props and state?', 'Props are inputs passed from a parent component. State is data managed by the component that can change over time.', 'A product name can be a prop; a cart count can be state.')]: story += qa(q,a,e)

story += [P('8. HR Questions and Safe Answers', 'Section')]
for q,a,e in [
('What is your strength?', 'My strength is that I learn systematically. I break a problem into smaller parts, practise the basics and ask focused questions when needed.', 'Give one real example.'),
('What is your weakness?', 'Earlier I spent too long trying to solve problems alone. I now set a time limit, document what I tried and ask for guidance with clear details.', 'Choose a weakness you are actively improving.'),
('Tell us about a failure.', 'In [situation], my first approach did not work because [reason]. I corrected it by [action], and I learned to [lesson].', 'Keep the focus on learning and ownership.'),
('How do you handle deadlines?', 'I clarify the expected result, divide the work, finish the high-risk parts early, and communicate quickly if I see a problem.', 'Do not promise impossible timelines.'),
('Where do you see yourself in five years?', 'I want to become a dependable engineer who can own modules, understand system design and contribute to meaningful CDAC projects.', 'Keep it realistic and role-related.'),
('Do you have questions for us?', 'Yes. What would be the first project or technology area for this role, and what would success look like in the first three months?', 'Ask one or two thoughtful questions.')]: story += qa(q,a,e)

story += [P('9. AI, AI Tools and Decision-Making Questions', 'Section'), P('These questions test whether you can use AI responsibly, explain your thinking and make decisions instead of blindly trusting a tool.', 'Small')]
for q,a,e in [
('How do you use AI in your daily work or learning?', 'I use AI as an assistant, not as a replacement for my thinking. I use it to understand concepts, generate ideas, find possible bugs and create a first draft. I verify important answers using documentation, testing and my own reasoning.', 'For coding, I may ask AI for possible approaches, then I test the code and understand every line before using it.'),
('How would you use AI in a CDAC project?', 'First I would understand the project requirement and data. Then I would identify where AI adds real value, such as classification, prediction, search or summarization. I would create a baseline, measure accuracy and cost, check security and privacy, and keep human review for important decisions.', 'Do not add AI just because it is popular.'),
('Do you blindly trust AI-generated answers or code?', 'No. AI can produce confident but incorrect answers. I verify the logic, run tests, check official documentation and review security implications before using the output.', 'An answer that compiles can still be logically or security-wise wrong.'),
('What is hallucination in AI?', 'An AI hallucination is an answer that sounds believable but is false, unsupported or invented. I reduce it by giving clear context, asking for sources, checking the output and using trusted data.', 'A model may invent a library function or a research paper that does not exist.'),
('How do you decide whether to use AI or a normal program?', 'I use a normal rule-based program when the rules are clear and stable. I consider AI when the input is complex, patterns must be learned or natural language is involved. I compare accuracy, explainability, cost, latency, privacy and maintenance.', 'A tax calculation should normally use tested rules, not a language model.'),
('How do you protect confidential data while using AI tools?', 'I do not paste passwords, personal data, source code or confidential project information into an unapproved tool. I anonymize data, follow the organization policy and use approved private systems when required.', 'Replace real customer names with IDs before testing a prototype.'),
('What is bias in AI and how would you handle it?', 'Bias means the system performs unfairly or differently for certain groups because of the data, labels or design. I would inspect the training data, evaluate results by group, improve the data, choose suitable metrics and keep human review.', 'A hiring model should be checked for unequal error rates across groups.'),
('When should a human make the final decision?', 'A human should stay involved when the decision affects safety, health, employment, finance, legal rights or access to important services. AI can provide recommendations, but the process should be explainable and appealable.', 'AI may flag a loan application, but a trained reviewer should handle exceptions.'),
('How do you evaluate an AI model?', 'I choose a metric based on the problem, split data into training and test sets, compare against a simple baseline, check errors and test on realistic data. I also consider speed, cost, privacy, robustness and fairness.', 'For medical screening, recall may be more important than accuracy alone.'),
('What would you do if AI gives two different answers?', 'I would restate the problem clearly, check the assumptions, compare both answers with documentation or trusted sources, test them with examples and ask a subject expert if the decision is important.', 'I would not choose the answer merely because it sounds more confident.'),
('How do you make a decision when you do not have complete information?', 'I separate facts from assumptions, identify the risk, collect the most useful missing information, compare options and choose a reversible step when possible. I communicate the uncertainty clearly.', 'For a production change, I may first run a small test or canary release.'),
('Tell us about a time you changed your decision.', 'Initially I chose [option] because of [reason]. After seeing [new evidence], I compared the risks and changed to [new option]. The result was [result]. I learned that changing a decision after good evidence is a strength, not a failure.', 'Use a real project or academic example.'),
('How do you handle disagreement with a teammate about an AI or technical decision?', 'I first understand their reasoning, then compare both options against agreed requirements and measurable evidence. If needed, I suggest a small experiment. I support the final team decision and document the trade-off.', 'Focus on the problem, not on winning the argument.'),
('What is prompt engineering?', 'Prompt engineering means giving an AI tool clear instructions, context, constraints and an expected output format so the response is more useful.', 'Ask: “Explain SQL joins for a beginner, use a simple table example, and compare INNER JOIN with LEFT JOIN.”'),
('What is generative AI?', 'Generative AI creates new content such as text, code, images or audio by learning patterns from data.', 'A language model can draft an explanation or code, but the output still needs review.'),
('What is the difference between AI, machine learning and deep learning?', 'AI is the broad field of making systems perform intelligent tasks. Machine learning lets systems learn patterns from data. Deep learning is machine learning using multi-layer neural networks.', 'Spam detection can use machine learning; image recognition often uses deep learning.'),
('What are the risks of using AI at work?', 'Important risks include incorrect output, data leakage, bias, security vulnerabilities, copyright concerns, overdependence and lack of explainability. I manage them through policy, human review, testing and documentation.', 'Never allow an AI tool to make an irreversible production change without approval.')]: story += qa(q,a,e)

story += [P('10. Last-Minute Revision Checklist', 'Section'), bullets([
'Prepare a 60-second introduction.',
'Explain every project in two minutes: problem, users, technologies, your work, challenge and result.',
'Revise one programming language deeply instead of five languages superficially.',
'Practise reverse linked list, palindrome, Two Sum, binary search and duplicate removal.',
'Revise SQL joins, GROUP BY, second-highest salary, normalization and ACID.',
'Revise OOP, process versus thread, deadlock, OSI, TCP versus UDP and REST.',
'Do not claim a skill that you cannot explain.',
'Answer with: definition, simple example, then practical use.',
'If you do not know, say: “I am not fully sure, but my understanding is...” and explain what you know.',
'Sleep properly, carry documents and join or arrive early.'
]), P('A simple answer formula', 'Subsection'), P('<b>Definition -> Example -> Use.</b> For example: “A stack follows LIFO. A pile of plates is an example. It is used in function calls and undo operations.”', 'Tip'), P('11. Sources Used', 'Section'), P('The handbook is based on public interview experiences and CDAC recruitment information. These are reports, not a guaranteed official question paper.', 'Small')]
sources = [
('CDAC official current jobs', 'https://cdac.in/index.aspx?id=current_jobs'),
('Reddit: CDAC technical interview experience', 'https://www.reddit.com/r/developersIndia/comments/1pn3c30/has_anyone_attended_any_cdac_technical_interview/'),
('Reddit: cybersecurity Project Engineer experience', 'https://www.reddit.com/r/CDAC_DAC/comments/1tbd259/written_exam_experience_cybersecurity_project/'),
('Naukri Code 360: CDAC Associate Professional', 'https://www.naukri.com/code360/interview-experiences/cdac-centre-for-development-of-advanced-computing/interview-experience-by-nov-2020-exp-0-2-years-532'),
('Glassdoor: CDAC interview question report', 'https://www.glassdoor.co.in/Interview/They-will-ask-you-to-introduce-yourself-Then-about-your-project-that-you-made-during-the-CDAC-course-For-PGDAC-Spr-QTN_5381997.htm'),
('Public CDAC interview compilation', 'https://interviewquestions.app/cdac/interview-experience/')]
for name,url in sources:
    story.append(P(f'<b>{escape(name)}</b><br/><font color="#1F5A89">{escape(url)}</font>', 'Small'))

doc = BaseDocTemplate(str(OUT), pagesize=A4, rightMargin=RIGHT, leftMargin=LEFT, topMargin=TOP, bottomMargin=BOTTOM, title='CDAC Associate Interview Handbook', author='OpenAI')
frame = Frame(LEFT, BOTTOM, PAGE_W-LEFT-RIGHT, PAGE_H-TOP-BOTTOM, id='normal')
doc.addPageTemplates([PageTemplate(id='main', frames=[frame], onPage=footer)])
doc.build(story)
print(OUT.resolve())
