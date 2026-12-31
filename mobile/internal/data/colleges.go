package data

import "strings"

const OtherCollegeOption = "Other"

// WestBengalColleges contains a comprehensive list of universities, government
// engineering colleges, and private/autonomous institutes in West Bengal.
var WestBengalColleges = []string{
	// Institutes of National Importance & Central Universities
	"Indian Institute of Technology, Kharagpur",
	"Indian Institute of Engineering Science and Technology, Shibpur",
	"National Institute of Technology, Durgapur",
	"Indian Institute of Information Technology, Kalyani",
	"Indian Institute of Science Education and Research, Kolkata",
	"Indian Statistical Institute, Kolkata",
	"Indian Institute of Management, Calcutta",
	"Visva-Bharati University, Santiniketan",
	"Aliah University, Kolkata",
	"S. N. Bose National Centre for Basic Sciences, Kolkata",
	"Saha Institute of Nuclear Physics, Kolkata",

	// State & Public Universities
	"Jadavpur University",
	"University of Calcutta",
	"Maulana Abul Kalam Azad University of Technology (MAKAUT), West Bengal",
	"Presidency University, Kolkata",
	"University of Burdwan",
	"University of Kalyani",
	"University of North Bengal",
	"Vidyasagar University",
	"University of Gour Banga",
	"West Bengal State University",
	"West Bengal University of Technology (In-House), Haringhata",
	"Kazi Nazrul University, Asansol",
	"Cooch Behar Panchanan Barma University",
	"Bankura University",
	"Raiganj University",
	"Sidho-Kanho-Birsha University, Purulia",
	"Diamond Harbour Women's University",
	"Rabindra Bharati University, Kolkata",
	"Bidhan Chandra Krishi Viswavidyalaya",
	"Uttar Banga Krishi Viswavidyalaya",
	"West Bengal University of Animal and Fishery Sciences",
	"West Bengal University of Health Sciences",
	"Netaji Subhas Open University",

	// Government Engineering & Technology Colleges
	"Kalyani Government Engineering College",
	"Jalpaiguri Government Engineering College",
	"Government College of Engineering and Ceramic Technology, Kolkata",
	"Government College of Engineering and Leather Technology, Kolkata",
	"Government College of Engineering and Textile Technology, Berhampore",
	"Government College of Engineering and Textile Technology, Serampore",
	"Cooch Behar Government Engineering College",
	"Ramkrishna Mahato Government Engineering College, Purulia",
	"Ghani Khan Choudhury Institute of Engineering and Technology, Malda",
	"Alipurduar Government Engineering and Management College",
	"Institute of Engineering and Management (IEM), Salt Lake, Kolkata",

	// Prominent Autonomous & Private Engineering Colleges (MAKAUT & WB)
	"Haldia Institute of Technology",
	"Heritage Institute of Technology, Kolkata",
	"Techno Main Salt Lake, Kolkata",
	"Techno India University, Kolkata",
	"Techno International New Town, Kolkata",
	"Techno International Batanagar, Kolkata",
	"Techno Engineering College Banipur",
	"Netaji Subhash Engineering College, Kolkata",
	"RCC Institute of Information Technology, Kolkata",
	"B. P. Poddar Institute of Management and Technology, Kolkata",
	"St. Thomas' College of Engineering and Technology, Kolkata",
	"Narula Institute of Technology, Agarpara",
	"Guru Nanak Institute of Technology, Panihati",
	"JIS College of Engineering, Kalyani",
	"JIS University, Agarpara",
	"Dr. B. C. Roy Engineering College, Durgapur",
	"Asansol Engineering College",
	"Siliguri Institute of Technology",
	"Academy of Technology, Adisaptagram",
	"MCKV Institute of Engineering, Liluah",
	"Meghnad Saha Institute of Technology, Kolkata",
	"Future Institute of Engineering and Management, Kolkata",
	"Future Institute of Technology, Garia",
	"Bengal Institute of Technology, Kolkata",
	"Bengal College of Engineering and Technology, Durgapur",
	"Calcutta Institute of Engineering and Management, Kolkata",
	"Calcutta Institute of Technology, Uluberia",
	"University of Engineering and Management (UEM), Kolkata",
	"Brainware University, Barasat",
	"Adamas University, Barasat",
	"Sister Nivedita University, Kolkata",
	"Amity University, Kolkata",
	"St. Xavier's University, Kolkata",
	"St. Xavier's College, Kolkata",
	"Swami Vivekananda University, Barrackpore",
	"The Neotia University, Sarisa",
	"Neotia Institute of Technology, Management and Science (NITMAS)",
	"Seacom Engineering College, Howrah",
	"Seacom Skills University, Birbhum",
	"OmDayal Group of Institutions, Uluberia",
	"Budge Budge Institute of Technology, Kolkata",
	"Dream Institute of Technology, Kolkata",
	"Gargi Memorial Institute of Technology, Baruipur",
	"Supreme Knowledge Foundation Group of Institutions, Mankundu",
	"Hooghly Engineering and Technology College",
	"Mallabhum Institute of Technology, Bishnupur",
	"Murshidabad College of Engineering and Technology",
	"Bankura Unnayani Institute of Engineering",
	"Dr. Sudhir Chandra Sur Institute of Technology, Dum Dum",
	"Greater Kolkata College of Engineering and Management, Baruipur",
	"Gurunanak Institute of Pharmaceutical Science and Technology",
	"Camellia Institute of Technology, Madhyamgram",
	"Camellia Institute of Engineering and Technology, Budbud",
	"Camellia School of Engineering and Technology, Barasat",
	"Durgapur Institute of Advanced Technology and Management",
	"Aryabhatta Institute of Engineering and Management, Durgapur",
	"NSHM Knowledge Campus, Durgapur",
	"NSHM Knowledge Campus, Kolkata",
	"Kanksa Academy of Technology and Management, Durgapur",
	"Sanaka Educational Trust's Group of Institutions, Durgapur",
	"College of Engineering and Management, Kolaghat",
	"Birbhum Institute of Engineering and Technology, Suri",
	"Bengal Institute of Technology and Management, Santiniketan",
	"IMPS College of Engineering and Technology, Malda",
	"Global Institute of Management and Technology, Krishnanagar",
	"Ideal Institute of Engineering, Kalyani",
	"Elitte College of Engineering, Sodepur",
	"Kingston Engineering College, Barasat",
	"Swami Vivekananda Institute of Science and Technology, Kolkata",
	"Pailan College of Management and Technology, Kolkata",
	"Regent Education and Research Foundation, Barrackpore",
	"R. R. Group of Institutions, Barasat",
	"Abacus Institute of Engineering and Management, Mogra",
	"Bishnupur Public Institute of Engineering",
	"Surendra Institute of Engineering and Management, Siliguri",
	"Hemnalini Memorial College of Engineering, Kalyani",
	"JLD Engineering and Management College, Baruipur",
	"Dumkal Institute of Engineering and Technology",
	"Modern Institute of Engineering and Technology, Bandel",
	"Saroj Mohan Institute of Technology, Guptipara",
	"Kanad Institute of Engineering and Management, Mankar",
	"Management and Science Institute (MSI), Kolkata",
	"Scottish Church College, Kolkata",
	"Ramakrishna Mission Vivekananda Centenary College, Rahara",
	"Ramakrishna Mission Residential College, Narendrapur",
	"Ramakrishna Mission Vidyamandira, Belur Math",
	"Asutosh College, Kolkata",
	"Bethune College, Kolkata",
	"Lady Brabourne College, Kolkata",
	"Midnapore College",
	"Bankura Christian College",
	"Krishnath College, Berhampore",
	"Maulana Azad College, Kolkata",
	"City College, Kolkata",
	"Loreto College, Kolkata",
	"Bhawanipur Education Society College, Kolkata",
	"Heritage College, Kolkata",
}

// MajorIndianColleges lists prominent institutes outside West Bengal.
var MajorIndianColleges = []string{
	// IITs
	"Indian Institute of Technology, Bombay",
	"Indian Institute of Technology, Delhi",
	"Indian Institute of Technology, Madras",
	"Indian Institute of Technology, Kanpur",
	"Indian Institute of Technology, Roorkee",
	"Indian Institute of Technology, Guwahati",
	"Indian Institute of Technology, Hyderabad",
	"Indian Institute of Technology (BHU), Varanasi",
	"Indian Institute of Technology, Indore",
	"Indian Institute of Technology, Gandhinagar",
	"Indian Institute of Technology, Ropar",
	"Indian Institute of Technology, Patna",
	"Indian Institute of Technology, Bhubaneswar",
	"Indian Institute of Technology, Mandi",
	"Indian Institute of Technology, Jodhpur",
	"Indian Institute of Technology (ISM), Dhanbad",

	// NITs
	"National Institute of Technology, Tiruchirappalli",
	"National Institute of Technology Karnataka, Surathkal",
	"National Institute of Technology, Warangal",
	"National Institute of Technology, Rourkela",
	"National Institute of Technology, Calicut",
	"Motilal Nehru National Institute of Technology, Allahabad",
	"Malaviya National Institute of Technology, Jaipur",
	"National Institute of Technology, Kurukshetra",
	"Visvesvaraya National Institute of Technology, Nagpur",
	"Sardar Vallabhbhai National Institute of Technology, Surat",
	"National Institute of Technology, Silchar",
	"National Institute of Technology, Jamshedpur",
	"National Institute of Technology, Patna",
	"National Institute of Technology, Raipur",
	"National Institute of Technology, Hamirpur",
	"National Institute of Technology, Jalandhar",

	// IIITs & IISc
	"Indian Institute of Science, Bengaluru",
	"International Institute of Information Technology, Hyderabad",
	"International Institute of Information Technology, Bangalore",
	"Indraprastha Institute of Information Technology, Delhi",
	"Indian Institute of Information Technology, Allahabad",
	"Indian Institute of Information Technology, Lucknow",
	"ABV-Indian Institute of Information Technology and Management, Gwalior",

	// BITS & Major Public/Private Institutes
	"BITS Pilani, Pilani Campus",
	"BITS Pilani, K. K. Birla Goa Campus",
	"BITS Pilani, Hyderabad Campus",
	"Delhi Technological University (DTU)",
	"Netaji Subhas University of Technology (NSUT), Delhi",
	"Vellore Institute of Technology (VIT), Vellore",
	"VIT Chennai",
	"SRM Institute of Science and Technology, Kattankulathur",
	"Manipal Institute of Technology, Manipal",
	"Thapar Institute of Engineering and Technology, Patiala",
	"Amrita Vishwa Vidyapeetham, Coimbatore",
	"Punjab Engineering College (PEC), Chandigarh",
	"COEP Technological University, Pune",
	"Veermata Jijabai Technological Institute (VJTI), Mumbai",
	"RV College of Engineering, Bengaluru",
	"BMS College of Engineering, Bengaluru",
	"M. S. Ramaiah Institute of Technology, Bengaluru",
	"Anna University, Chennai",
	"Birla Institute of Technology, Mesra",
	"Kalinga Institute of Industrial Technology (KIIT), Bhubaneswar",
	"Siksha 'O' Anusandhan (SOA), Bhubaneswar",
	"Lovely Professional University (LPU), Punjab",
	"Chandigarh University",
	"PES University, Bengaluru",
	"DA-IICT, Gandhinagar",
}

// AllCollegeOptions returns all West Bengal colleges, major Indian institutes,
// and "Other" at the end for custom input.
func AllCollegeOptions() []string {
	out := make([]string, 0, len(WestBengalColleges)+len(MajorIndianColleges)+1)
	out = append(out, WestBengalColleges...)
	out = append(out, MajorIndianColleges...)
	out = append(out, OtherCollegeOption)
	return out
}

// IsKnownCollege reports whether name matches a built-in college option.
func IsKnownCollege(name string) bool {
	target := strings.ToLower(strings.TrimSpace(name))
	if target == "" {
		return false
	}
	for _, c := range WestBengalColleges {
		if strings.ToLower(c) == target {
			return true
		}
	}
	for _, c := range MajorIndianColleges {
		if strings.ToLower(c) == target {
			return true
		}
	}
	return false
}
