"""
Quiz generation engine.

- AI path: provider generates structured MCQs (parsed & validated).
- Offline path: builds real MCQs from study text using definition-style
  sentences ("X is/are/means ...") and a curated topic bank when the
  student only supplies a topic name.
"""

import json
import random
import re

from services import ai_service

VALID_DIFFICULTIES = ("easy", "medium", "hard")


# ---------------------------------------------------------------------------
# AI path
# ---------------------------------------------------------------------------

def generate_with_ai(topic: str, text: str, count: int, difficulty: str):
    source = f"TOPIC: {topic}\n\n" if topic else "Use this study material:\n\n"
    if text:
        source += text[:16000]
    prompt = (
        f"Generate exactly {count} multiple-choice questions ({difficulty} difficulty) "
        "for a B.Tech computer science student.\n\n"
        f"{source}\n\n"
        "Return ONLY valid JSON (no markdown fences) shaped exactly like:\n"
        '[{"question": "...", "options": ["A","B","C","D"], "answer": 0, '
        '"explanation": "1-2 sentences"}, ...]\n'
        "Where 'answer' is the 0-based index of the correct option and every "
        "option is a plausible distractor."
    )
    reply, _mode = ai_service.ai_generate_text(prompt)
    cleaned = re.sub(r"^```(?:json)?|```$", "", reply.strip(), flags=re.MULTILINE).strip()
    # Grab the outermost JSON array even if the model added prose around it.
    match = re.search(r"\[.*\]", cleaned, re.DOTALL)
    if not match:
        raise ValueError("AI did not return a JSON question list")
    questions = json.loads(match.group(0))
    return validate_questions(questions)


def validate_questions(questions):
    valid = []
    for q in questions:
        try:
            options = [str(o) for o in q["options"]]
            answer = int(q["answer"])
            if len(options) < 2 or not (0 <= answer < len(options)):
                continue
            valid.append(
                {
                    "question": str(q["question"]).strip(),
                    "options": options,
                    "answer": answer,
                    "explanation": str(q.get("explanation", "")).strip(),
                }
            )
        except (KeyError, TypeError, ValueError):
            continue
    if not valid:
        raise ValueError("No valid questions after parsing")
    return valid


# ---------------------------------------------------------------------------
# Offline engine
# ---------------------------------------------------------------------------

TOPIC_BANK = {
    "python": [
        {"question": "Which data structure in Python is immutable?", "options": ["list", "tuple", "dict", "set"], "answer": 1, "explanation": "Tuples are immutable; lists, dicts and sets can be modified."},
        {"question": "What does len('hello') return?", "options": ["4", "5", "6", "Error"], "answer": 1, "explanation": "'hello' has 5 characters."},
        {"question": "Which keyword defines a function in Python?", "options": ["func", "function", "def", "lambda only"], "answer": 2, "explanation": "Functions are defined with 'def'; lambda is for anonymous one-liners."},
        {"question": "What is the output of 7 // 2 in Python 3?", "options": ["3.5", "3", "4", "Error"], "answer": 1, "explanation": "// is floor division, so 7 // 2 == 3."},
        {"question": "Which structure maps keys to values?", "options": ["list", "tuple", "dictionary", "array"], "answer": 2, "explanation": "Dictionaries store key-value pairs with O(1) average lookup."},
        {"question": "How do you start an infinite loop?", "options": ["while 1:", "for i in infinity:", "loop:", "repeat:"], "answer": 0, "explanation": "Any truthy condition like 'while 1:' or 'while True:' runs forever unless broken."},
        {"question": "What type does input() return in Python 3?", "options": ["int", "str", "float", "bytes"], "answer": 1, "explanation": "input() always returns a string; convert with int()/float()."},
        {"question": "Which module provides mathematical functions like sqrt()?", "options": ["math", "numbers", "calc", "numeric"], "answer": 0, "explanation": "The standard 'math' module provides sqrt, floor, ceil, etc."},
    ],
    "java": [
        {"question": "Which keyword is used to inherit a class in Java?", "options": ["implements", "extends", "inherits", "super"], "answer": 1, "explanation": "'extends' inherits a class; 'implements' inherits an interface."},
        {"question": "Java source files compile to what?", "options": ["Machine code", "Bytecode (.class)", "Assembly", "Scripts"], "answer": 1, "explanation": "javac produces JVM bytecode executed at runtime."},
        {"question": "Which is NOT an OOP pillar?", "options": ["Encapsulation", "Polymorphism", "Compilation", "Inheritance"], "answer": 2, "explanation": "The four pillars are encapsulation, inheritance, polymorphism and abstraction."},
        {"question": "What is the size of an int in Java?", "options": ["8 bits", "16 bits", "32 bits", "Platform dependent"], "answer": 2, "explanation": "Java ints are always 32 bits, unlike C/C++."},
        {"question": "Which collection allows unique elements only?", "options": ["ArrayList", "HashMap", "HashSet", "LinkedList"], "answer": 2, "explanation": "HashSet rejects duplicates."},
        {"question": "What does JVM stand for?", "options": ["Java Virtual Machine", "Java Verified Method", "Just Variable Memory", "Java Variable Module"], "answer": 0, "explanation": "The JVM executes bytecode and enables platform independence."},
    ],
    "sql": [
        {"question": "Which clause filters grouped rows?", "options": ["WHERE", "HAVING", "GROUP BY", "ORDER BY"], "answer": 1, "explanation": "HAVING filters after GROUP BY; WHERE filters raw rows."},
        {"question": "Which command removes a table entirely (structure + data)?", "options": ["DELETE", "TRUNCATE", "DROP", "REMOVE"], "answer": 2, "explanation": "DROP deletes the table definition; DELETE/TRUNCATE remove rows only."},
        {"question": "Which join keeps unmatched rows from the left table?", "options": ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "CROSS JOIN"], "answer": 1, "explanation": "LEFT JOIN returns all left rows plus matches."},
        {"question": "What does NULL represent?", "options": ["Zero", "Empty string", "An unknown/missing value", "Space"], "answer": 2, "explanation": "NULL means the value is unknown or absent."},
        {"question": "Which function counts distinct values?", "options": ["COUNT()", "COUNT DISTINCT", "COUNT(DISTINCT col)", "UNIQUE COUNT"], "answer": 2, "explanation": "COUNT(DISTINCT column) counts unique values."},
        {"question": "What is a primary key?", "options": ["Any indexed column", "A unique non-null row identifier", "A foreign reference", "The first column"], "answer": 1, "explanation": "It uniquely identifies each row and cannot be NULL."},
    ],
    "machine learning": [
        {"question": "Predicting house prices is which type of problem?", "options": ["Classification", "Regression", "Clustering", "Reinforcement"], "answer": 1, "explanation": "Continuous outputs like price are regression tasks."},
        {"question": "What is overfitting?", "options": ["Model too simple", "Model memorizes training data, generalizes poorly", "Too little training data", "Model converging"], "answer": 1, "explanation": "Overfit models score well on training data but poorly on unseen data."},
        {"question": "K-Means is which type of algorithm?", "options": ["Supervised", "Unsupervised clustering", "Reinforcement", "Ensemble"], "answer": 1, "explanation": "It clusters unlabelled data into k groups."},
        {"question": "Which metric suits imbalanced classification best?", "options": ["Accuracy", "F1-score", "MSE", "RMSE"], "answer": 1, "explanation": "F1 balances precision and recall when classes are imbalanced."},
        {"question": "What does a confusion matrix show?", "options": ["Feature correlation", "TP/FP/TN/FN counts", "Model weights", "Learning rate"], "answer": 1, "explanation": "It tabulates true/false positives and negatives."},
        {"question": "Train/test split exists to check what?", "options": ["Speed", "Generalization to unseen data", "Memory use", "Data size"], "answer": 1, "explanation": "Held-out data estimates real-world performance."},
    ],
    "artificial intelligence": [
        {"question": "Which search is guaranteed optimal with an admissible heuristic?", "options": ["DFS", "BFS", "A*", "Greedy"], "answer": 2, "explanation": "A* with an admissible, consistent heuristic finds the optimal path."},
        {"question": "BFS uses which data structure?", "options": ["Stack", "Queue", "Heap", "Tree"], "answer": 1, "explanation": "BFS expands nodes level by level via a queue."},
        {"question": "The Turing Test measures what?", "options": ["Speed", "Indistinguishable human-like conversation", "Memory", "Accuracy"], "answer": 1, "explanation": "A judge chats with human and machine; indistinguishability passes."},
        {"question": "Minimax is used in which setting?", "options": ["Regression", "Adversarial two-player games", "Clustering", "Sorting"], "answer": 1, "explanation": "It models alternating moves between maximizing and minimizing players."},
        {"question": "Alpha-beta pruning improves minimax by doing what?", "options": ["Better results", "Skipping branches that cannot affect the outcome", "Random search", "Deep learning"], "answer": 1, "explanation": "It prunes provably irrelevant branches, speeding identical results."},
    ],
    "data structures": [
        {"question": "Average time to search a hash table?", "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"], "answer": 0, "explanation": "With a good hash function, lookup is constant time on average."},
        {"question": "Which structure is LIFO?", "options": ["Queue", "Stack", "Heap", "Graph"], "answer": 1, "explanation": "Stacks push/pop from the same end (Last In, First Out)."},
        {"question": "Worst-case complexity of QuickSort?", "options": ["O(n)", "O(n log n)", "O(n^2)", "O(log n)"], "answer": 2, "explanation": "Bad pivots (sorted input) degrade it to O(n^2); average is O(n log n)."},
        {"question": "Which traversal of a BST returns sorted order?", "options": ["Preorder", "Inorder", "Postorder", "Level order"], "answer": 1, "explanation": "Inorder traversal visits keys in ascending order."},
        {"question": "DFS uses which data structure?", "options": ["Queue", "Stack/recursion", "Array", "Hash map"], "answer": 1, "explanation": "DFS explores deep paths using a stack (or recursion)."},
        {"question": "A complete binary tree stored in an array with heap property is a...", "options": ["BST", "Heap", "Trie", "B-tree"], "answer": 1, "explanation": "Binary heaps support O(1) min/max and O(log n) insert."},
    ],
    "operating system": [
        {"question": "Which is NOT a deadlock necessary condition?", "options": ["Mutual exclusion", "Hold and wait", "Circular wait", "Round Robin"], "answer": 3, "explanation": "Deadlock requires the first three plus no preemption."},
        {"question": "Round Robin scheduling uses what to share CPU?", "options": ["Priority", "Time quantum", "Counters", "Flags"], "answer": 1, "explanation": "Each process runs for one time quantum then re-queues."},
        {"question": "Which page-replacement algorithm evicts the least recently used?", "options": ["FIFO", "LRU", "Optimal", "Random"], "answer": 1, "explanation": "LRU replaces the page untouched for the longest time."},
        {"question": "A semaphore value of 0 typically means...", "options": ["Resource free", "Resource unavailable", "Deadlock", "Overflow"], "answer": 1, "explanation": "Non-positive values indicate waiting processes."},
        {"question": "Thrashing is caused by...", "options": ["Too much RAM", "Excessive paging/activity", "Fast disk", "Few processes"], "answer": 1, "explanation": "Over-committed memory spends more time swapping than computing."},
    ],
    "computer network": [
        {"question": "Which layer of OSI does routing belong to?", "options": ["Data link", "Network", "Transport", "Session"], "answer": 1, "explanation": "The network layer handles addressing and routing (IP)."},
        {"question": "TCP differs from UDP because TCP is...", "options": ["Connectionless", "Connection-oriented and reliable", "Faster always", "Multicast"], "answer": 1, "explanation": "TCP guarantees ordered, reliable delivery via handshake and ACKs."},
        {"question": "A /26 subnet mask equals how many usable hosts?", "options": ["64", "62", "30", "126"], "answer": 1, "explanation": "/26 leaves 6 host bits: 64 addresses minus network and broadcast = 62."},
        {"question": "DNS primarily resolves...", "options": ["IP to MAC", "Domain names to IP addresses", "Ports", "Routes"], "answer": 1, "explanation": "DNS translates human-readable names into IPs."},
        {"question": "HTTPS uses which port by default?", "options": ["21", "80", "443", "8080"], "answer": 2, "explanation": "HTTPS traffic defaults to TCP port 443."},
    ],
}

ALIASES = {
    "py": "python", "python3": "python",
    "ml": "machine learning",
    "ai": "artificial intelligence",
    "dsa": "data structures", "data structure": "data structures",
    "dbms": "sql", "database": "sql", "mysql": "sql", "os": "operating system",
    "networks": "computer network", "cn": "computer network",
}

DIFFICULTY_HOW_MANY = {"easy": 1.0, "medium": 0.75, "hard": 0.6}


def offline_generate(topic: str, text: str, count: int, difficulty: str):
    questions = []
    if text:
        questions = _from_text(text)
    if len(questions) < count:
        bank_key = _resolve_bank_key(topic, text)
        bank = TOPIC_BANK.get(bank_key, [])
        pool = [dict(q) for q in bank if q not in questions]
        random.shuffle(pool)
        questions.extend(pool)
    if not questions:
        questions = TOPIC_BANK["data structures"][:]  # sensible default bank
    limit = max(2, min(count, len(questions)))
    picked = questions[:limit]
    if difficulty == "hard":
        # Prefer questions with more textual options (proxy for specificity).
        picked = sorted(picked, key=lambda q: -len(q["explanation"]))[:limit]
    random.shuffle(picked)
    note = (
        "Offline quiz (no AI key configured) - questions drawn from the built-in "
        "CS question bank / your pasted material."
    )
    return picked, note


def _resolve_bank_key(topic, text):
    key = (topic or "").strip().lower()
    key = ALIASES.get(key, key)
    if key in TOPIC_BANK:
        return key
    blob = (f"{topic or ''} {text[:400] or ''}").lower()
    best, best_hits = None, 0
    for name in TOPIC_BANK:
        hits = sum(1 for word in name.split() if word in blob)
        if hits > best_hits:
            best, best_hits = name, hits
    return best or "data structures"


def _from_text(text):
    """Build MCQs from definition-style sentences in the student's material."""
    questions = []
    sentences = re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", text).strip())
    candidates = []
    pattern = re.compile(
        r"^(?P<term>[A-Z][A-Za-z0-9 ()\-/]{2,60}?)\s+(?:is|are|means|refers to|is defined as)\s+(?P<def>.{15,200}?)[.?!]?$"
    )
    for sentence in sentences:
        match = pattern.match(sentence.strip())
        if match:
            candidates.append((match.group("term").strip(), match.group("def").strip()))
    if not candidates:
        return questions
    definitions = [d for _, d in candidates]
    for term, definition in candidates[:10]:
        distractors = [d for d in definitions if d != definition]
        random.shuffle(distractors)
        options = [definition] + distractors[:3]
        while len(options) < 4:
            options.append(f"None of these (about {term.split()[0].lower()})")
        correct_index = 0
        random.shuffle(options)
        correct_index = options.index(definition)
        questions.append(
            {
                "question": f'What does "{term}" refer to?',
                "options": options,
                "answer": correct_index,
                "explanation": f'Your material states: "{term}" is {definition}.',
            }
        )
    return questions
