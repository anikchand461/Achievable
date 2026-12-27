package data

// FacultyEntry represents an official IIT/IISc/NIT faculty portal.
type FacultyEntry struct {
	ID         string
	Institute  string
	Department string
	Focus      string
	PortalURL  string
}

// DrdoLab represents a DRDO laboratory or internship directory entry.
type DrdoLab struct {
	ID     string
	Code   string
	Name   string
	City   string
	Domain string
	URL    string
}

// ResearchStep represents one phase of the Research Desk roadmap.
type ResearchStep struct {
	ID            string
	Phase         string
	Title         string
	Detail        string
	ResourceLabel string
	ResourceURL   string
}

// CheatSheet represents a quick-reference sheet with inline summary points.
type CheatSheet struct {
	ID       string
	Title    string
	Category string
	Summary  string
	Snippets []string
	URL      string
}

// LibraryItem represents an open-access engineering book or interactive tech lab.
type LibraryItem struct {
	ID       string
	Title    string
	Category string // "Books" or "Tech Labs"
	Provider string
	Summary  string
	URL      string
}

// FunItem represents an open-source break-zone activity.
type FunItem struct {
	ID      string
	Title   string
	Tag     string
	Summary string
	URL     string
}

var FacultyDirectory = []FacultyEntry{
	{
		ID:         "iisc-csa",
		Institute:  "IISc Bengaluru",
		Department: "Computer Science & Automation (CSA)",
		Focus:      "Systems, ML, Theory, Security",
		PortalURL:  "https://www.csa.iisc.ac.in/people-faculty/",
	},
	{
		ID:         "iitb-cse",
		Institute:  "IIT Bombay",
		Department: "Computer Science & Engineering",
		Focus:      "AI/ML, Networks, Compilers, Graphics",
		PortalURL:  "https://www.cse.iitb.ac.in/people/faculty",
	},
	{
		ID:         "iitd-cse",
		Institute:  "IIT Delhi",
		Department: "Computer Science & Engineering",
		Focus:      "Distributed Systems, Vision, NLP, Algorithms",
		PortalURL:  "https://www.cse.iitd.ac.in/index.php/2011-12-29-23-14-30/faculty",
	},
	{
		ID:         "iitm-cse",
		Institute:  "IIT Madras",
		Department: "Computer Science & Engineering",
		Focus:      "Data Science, Hardware, Security, AI",
		PortalURL:  "https://www.cse.iitm.ac.in/listpeople.php?arg=MSQw",
	},
	{
		ID:         "iitkgp-cse",
		Institute:  "IIT Kharagpur",
		Department: "Computer Science & Engineering",
		Focus:      "VLSI, Embedded, ML, Information Retrieval",
		PortalURL:  "https://cse.iitkgp.ac.in/?faculty.html",
	},
	{
		ID:         "iitk-cse",
		Institute:  "IIT Kanpur",
		Department: "Computer Science & Engineering",
		Focus:      "Cybersecurity, Crypto, AI, Systems",
		PortalURL:  "https://www.cse.iitk.ac.in/pages/Faculty.html",
	},
	{
		ID:         "iiith-research",
		Institute:  "IIIT Hyderabad",
		Department: "Research Centers (CVIT, LTRC, SERC)",
		Focus:      "Computer Vision, NLP, Software Engineering",
		PortalURL:  "https://www.iiit.ac.in/people/faculty/",
	},
	{
		ID:         "nit-dgp",
		Institute:  "NIT Durgapur",
		Department: "CSE & ECE Faculty Directory",
		Focus:      "IoT, Signal Processing, ML, Networks",
		PortalURL:  "https://nitdgp.ac.in/p/departments",
	},
}

var DrdoLabs = []DrdoLab{
	{
		ID:     "cair",
		Code:   "CAIR",
		Name:   "Centre for Artificial Intelligence & Robotics",
		City:   "Bengaluru",
		Domain: "AI, Robotics, Autonomous Systems, Cyber Security",
		URL:    "https://www.drdo.gov.in/drdo/labs-and-establishments/centre-artificial-intelligence-robotics-cair",
	},
	{
		ID:     "sspl",
		Code:   "SSPL",
		Name:   "Solid State Physics Laboratory",
		City:   "Delhi",
		Domain: "Semiconductors, Photonics, Materials & Devices",
		URL:    "https://www.drdo.gov.in/drdo/labs-and-establishments/solid-state-physics-laboratory-sspl",
	},
	{
		ID:     "deal",
		Code:   "DEAL",
		Name:   "Defence Electronics Applications Laboratory",
		City:   "Dehradun",
		Domain: "Satcom, RF, Microwave, Wireless Communications",
		URL:    "https://www.drdo.gov.in/drdo/labs-and-establishments/defence-electronics-applications-laboratory-deal",
	},
	{
		ID:     "dare",
		Code:   "DARE",
		Name:   "Defence Avionics Research Establishment",
		City:   "Bengaluru",
		Domain: "Avionics, Embedded Systems, Radar & EW",
		URL:    "https://www.drdo.gov.in/drdo/labs-and-establishments/defence-avionics-research-establishment-dare",
	},
	{
		ID:     "drdl",
		Code:   "DRDL",
		Name:   "Defence Research & Development Laboratory",
		City:   "Hyderabad",
		Domain: "Aerodynamics, Propulsion, Guidance & Control",
		URL:    "https://www.drdo.gov.in/drdo/labs-and-establishments/defence-research-development-laboratory-drdl",
	},
	{
		ID:     "issa",
		Code:   "ISSA",
		Name:   "Institute for Systems Studies & Analyses",
		City:   "Delhi",
		Domain: "Modeling, Simulation, Operations Research",
		URL:    "https://www.drdo.gov.in/drdo/labs-and-establishments/institute-systems-studies-analyses-issa",
	},
	{
		ID:     "sag",
		Code:   "SAG",
		Name:   "Scientific Analysis Group",
		City:   "Delhi",
		Domain: "Cryptology, Information Security, Signal Analysis",
		URL:    "https://www.drdo.gov.in/drdo/labs-and-establishments/scientific-analysis-group-sag",
	},
	{
		ID:     "drdo-all",
		Code:   "DRDO HQ",
		Name:   "All DRDO Labs & Internship Directory",
		City:   "Pan-India",
		Domain: "Official DRDO Labs, Directors & Student Training Info",
		URL:    "https://www.drdo.gov.in/drdo/labs-establishment",
	},
}

var ResearchRoadmap = []ResearchStep{
	{
		ID:            "res-step-1",
		Phase:         "Phase 1 · Foundations",
		Title:         "Pick 1–2 Focused Research Domains",
		Detail:        "Choose a narrow area (e.g. Computer Vision, Distributed Systems, VLSI, or Cryptology) instead of generic 'AI/Web'.",
		ResourceLabel: "Papers With Code",
		ResourceURL:   "https://paperswithcode.com/",
	},
	{
		ID:            "res-step-2",
		Phase:         "Phase 2 · Reading",
		Title:         "Read 5–10 Recent Papers & Summarize",
		Detail:        "Use the 3-pass method: skim abstract/figures, understand method, then reproduce baseline code.",
		ResourceLabel: "Google Scholar",
		ResourceURL:   "https://scholar.google.com/",
	},
	{
		ID:            "res-step-3",
		Phase:         "Phase 3 · Proof of Work",
		Title:         "Build 1 Reproducible Implementation",
		Detail:        "Publish clean GitHub code with benchmarks, ablations, and a concise README—professors check repos before replying.",
		ResourceLabel: "arXiv CS",
		ResourceURL:   "https://arxiv.org/archive/cs",
	},
	{
		ID:            "res-step-4",
		Phase:         "Phase 4 · Outreach",
		Title:         "Shortlist 15–20 Faculty or DRDO Labs",
		Detail:        "Match your mini-project to each professor's or lab's last 2 years of publications and apply through official portals.",
		ResourceLabel: "DRDO Labs",
		ResourceURL:   "https://www.drdo.gov.in/drdo/labs-establishment",
	},
}

var CheatSheets = []CheatSheet{
	{
		ID:       "cs-bigo",
		Title:    "DSA & Big-O Complexity",
		Category: "DSA",
		Summary:  "Time & space complexities for arrays, trees, graphs, and sorting.",
		Snippets: []string{
			"Binary Search: O(log n) · Two Pointers / Sliding Window: O(n)",
			"Merge / Heap Sort: O(n log n) · Quick Sort avg: O(n log n), worst: O(n^2)",
			"BFS / DFS: O(V + E) · Dijkstra (min-heap): O((V + E) log V)",
		},
		URL: "https://www.bigocheatsheet.com/",
	},
	{
		ID:       "cs-git",
		Title:    "Git & GitHub Essentials",
		Category: "Workflow",
		Summary:  "Branching, rebasing, stashing, and undoing commits safely.",
		Snippets: []string{
			"git switch -c feat/x  |  git rebase -i HEAD~3",
			"git stash push -m 'wip'  |  git stash pop",
			"git reset --soft HEAD~1 (keep staged)  |  git reflog (recover)",
		},
		URL: "https://education.github.com/git-cheat-sheet-education.pdf",
	},
	{
		ID:       "cs-linux",
		Title:    "Linux & Bash CLI",
		Category: "Systems",
		Summary:  "Process inspection, permissions, networking, and text pipelines.",
		Snippets: []string{
			"rg -n 'pattern' .  |  find . -name '*.go'  |  chmod +x script.sh",
			"ps aux | grep node  |  lsof -i :3000  |  kill -9 <pid>",
			"ssh -i key.pem user@host  |  tar -czvf out.tar.gz dir/",
		},
		URL: "https://devhints.io/bash",
	},
	{
		ID:       "cs-docker",
		Title:    "Docker & Containers",
		Category: "DevOps",
		Summary:  "Images, containers, compose, and cleanup commands.",
		Snippets: []string{
			"docker build -t app:latest .  |  docker run -p 8080:8080 app",
			"docker compose up -d --build  |  docker compose logs -f",
			"docker system prune -af (remove unused images/containers)",
		},
		URL: "https://docs.docker.com/get-started/docker_cheatsheet.pdf",
	},
	{
		ID:       "cs-sql",
		Title:    "SQL & Relational Queries",
		Category: "Data",
		Summary:  "Joins, window functions, CTEs, and indexing patterns.",
		Snippets: []string{
			"SELECT ... FROM a JOIN b ON a.id = b.a_id WHERE ... GROUP BY ... HAVING ...",
			"WITH cte AS (SELECT ...) SELECT *, ROW_NUMBER() OVER (PARTITION BY ...) FROM cte",
			"CREATE INDEX idx_col ON tbl(col); EXPLAIN ANALYZE SELECT ...;",
		},
		URL: "https://quickref.me/sql",
	},
	{
		ID:       "cs-sysdesign",
		Title:    "System Design Primer",
		Category: "Architecture",
		Summary:  "Caching, load balancing, sharding, queues, and CAP theorem.",
		Snippets: []string{
			"Latency: L1 ~1ns, RAM ~100ns, SSD ~100us, Same-region DC ~0.5ms",
			"Read-heavy: CDN + Redis Cache-Aside + Read Replicas",
			"Write-heavy: Kafka/SQS Queue + Partitioning / Consistent Hashing",
		},
		URL: "https://github.com/donnemartin/system-design-primer",
	},
	{
		ID:       "cs-python",
		Title:    "Python Quick Reference",
		Category: "Languages",
		Summary:  "Comprehensions, collections, typing, and async patterns.",
		Snippets: []string{
			"squares = [x*x for x in range(10) if x % 2 == 0]",
			"from collections import Counter, defaultdict, deque",
			"python -m venv .venv && source .venv/bin/activate",
		},
		URL: "https://quickref.me/python",
	},
	{
		ID:       "cs-cpp",
		Title:    "C++ STL for Competitive Coding",
		Category: "Languages",
		Summary:  "Containers, iterators, binary search, and fast I/O.",
		Snippets: []string{
			"ios::sync_with_stdio(false); cin.tie(nullptr);",
			"sort(v.begin(), v.end()); lower_bound(v.begin(), v.end(), x);",
			"priority_queue<int, vector<int>, greater<int>> minHeap;",
		},
		URL: "https://quickref.me/cpp",
	},
}

var LibraryItems = []LibraryItem{
	{
		ID:       "lib-ekumbh",
		Title:    "AICTE e-Kumbh Portal",
		Category: "Books",
		Provider: "AICTE India",
		Summary:  "Free AICTE-approved engineering textbooks and technical books in English & Indian languages.",
		URL:      "https://ekumbh.aicte-india.org/",
	},
	{
		ID:       "lib-vlabs",
		Title:    "IIT Virtual Labs",
		Category: "Tech Labs",
		Provider: "Ministry of Education / IITs",
		Summary:  "Remote & simulated university engineering labs across CSE, ECE, Mechanical, and Civil.",
		URL:      "https://www.vlab.co.in/",
	},
	{
		ID:       "lib-openstax",
		Title:    "OpenStax STEM Textbooks",
		Category: "Books",
		Provider: "Rice University",
		Summary:  "Peer-reviewed, openly licensed Calculus, Physics, Statistics, and CS textbooks.",
		URL:      "https://openstax.org/subjects",
	},
	{
		ID:       "lib-mitocw",
		Title:    "MIT OpenCourseWare Books & Notes",
		Category: "Books",
		Provider: "MIT",
		Summary:  "Complete lecture notes, textbooks, and problem sets for EECS and Mathematics.",
		URL:      "https://ocw.mit.edu/",
	},
	{
		ID:       "lib-sqlite",
		Title:    "SQLite Online",
		Category: "Tech Labs",
		Provider: "Interactive SQL Lab",
		Summary:  "Zero-setup browser SQL sandbox for testing queries, joins, and schemas.",
		URL:      "https://sqliteonline.com/",
	},
	{
		ID:       "lib-hoppscotch",
		Title:    "Hoppscotch API Studio",
		Category: "Tech Labs",
		Provider: "Open Source",
		Summary:  "Lightweight, fast API request builder for REST, GraphQL, and WebSockets.",
		URL:      "https://hoppscotch.io/",
	},
	{
		ID:       "lib-regex101",
		Title:    "Regex101",
		Category: "Tech Labs",
		Provider: "Interactive Debugger",
		Summary:  "Real-time regular expression tester, explainer, and debugger.",
		URL:      "https://regex101.com/",
	},
	{
		ID:       "lib-godbolt",
		Title:    "Compiler Explorer (Godbolt)",
		Category: "Tech Labs",
		Provider: "Open Source",
		Summary:  "Inspect C++, Rust, Go, and Zig assembly output side-by-side in real time.",
		URL:      "https://godbolt.org/",
	},
	{
		ID:       "lib-webvm",
		Title:    "WebVM Linux Sandbox",
		Category: "Tech Labs",
		Provider: "Leaning Technologies",
		Summary:  "Serverless Linux virtual machine running Debian/Bash directly in the browser.",
		URL:      "https://webvm.io/",
	},
	{
		ID:       "lib-tfplay",
		Title:    "TensorFlow Playground",
		Category: "Tech Labs",
		Provider: "Google",
		Summary:  "Tinker with neural networks, learning rates, and activation functions visually.",
		URL:      "https://playground.tensorflow.org/",
	},
	{
		ID:       "lib-nandgame",
		Title:    "NandGame",
		Category: "Tech Labs",
		Provider: "Interactive Hardware",
		Summary:  "Build a complete working computer from NAND gates up to ALU, RAM, and CPU.",
		URL:      "https://nandgame.com/",
	},
	{
		ID:       "lib-learngit",
		Title:    "Learn Git Branching",
		Category: "Tech Labs",
		Provider: "Open Source",
		Summary:  "Visual, level-based interactive sandbox for mastering git branch, merge, and rebase.",
		URL:      "https://learngitbranching.js.org/",
	},
}

var FunItems = []FunItem{
	{
		ID:      "fun-monkeytype",
		Title:   "Monkeytype",
		Tag:     "Typing",
		Summary: "Minimalist, customizable typing speed test to sharpen keyboard fluency.",
		URL:     "https://monkeytype.com/",
	},
	{
		ID:      "fun-lichess",
		Title:   "Lichess",
		Tag:     "Chess",
		Summary: "Free, ad-free, open-source online chess, puzzles, and tactics.",
		URL:     "https://lichess.org/",
	},
	{
		ID:      "fun-excalidraw",
		Title:   "Excalidraw",
		Tag:     "Sketchpad",
		Summary: "Hand-drawn virtual whiteboard for quick system diagrams and doodles.",
		URL:     "https://excalidraw.com/",
	},
	{
		ID:      "fun-quickdraw",
		Title:   "Quick, Draw!",
		Tag:     "AI Game",
		Summary: "20-second Pictionary challenge against a neural network.",
		URL:     "https://quickdraw.withgoogle.com/",
	},
}
