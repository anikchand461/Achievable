package data

import (
	"net/url"
	"regexp"
	"strings"
)

type ContributorCategory struct {
	ID    string
	Label string
}

type ContributorBook struct {
	ID          string
	Title       string
	Filename    string
	FilePath    string
	Category    string
	Contributor string
	ReadURL     string
	RawURL      string
	EmbedURL    string
	ThumbKey    string
}

var ContributorCategories = []ContributorCategory{
	{ID: "Data_Science", Label: "Data Science & AI/ML"},
	{ID: "cheatsheets", Label: "Cheatsheets"},
	{ID: "programming_language", Label: "Programming Languages"},
	{ID: "questions", Label: "Question Banks & Interview Prep"},
	{ID: "mechanical_engg", Label: "Mechanical Engineering"},
	{ID: "common", Label: "Common & Statistics"},
}

var contribRawPaths = []struct {
	Category string
	Paths    []string
}{
	{
		Category: "Data_Science",
		Paths: []string{
			"Data_Science/100-page-ML-book.pdf",
			"Data_Science/AI_for_Text_Analytics.pdf",
			"Data_Science/Auffarth_Ben_-_Generative_AI_with_LangChain_-_2023.pdf",
			"Data_Science/ComputerVIsion.pdf",
			"Data_Science/DataAnalysis_orelly3rdEdition.pdf",
			"Data_Science/Deep Learning by Ian Goodfellow, Yoshua Bengio, Aaron Courville.pdf",
			"Data_Science/Deep.Learning.for.Coders.with.fastai.and.PyTorch.Howard.Gugger.OReilly.pdf",
			"Data_Science/Design_ML_systems.pdf",
			"Data_Science/EssentialMathsDataScience_orelly.pdf",
			"Data_Science/Gans-in-action-deep-learning-with-generative-adversarial-networks.pdf",
			"Data_Science/Hands_on_ML2ndEdition.pdf",
			"Data_Science/Hands_on_ML3rdEdition.pdf",
			"Data_Science/Introduction2NN_DavidKriesel.pdf",
			"Data_Science/LLM Engineers Handbook.pdf",
			"Data_Science/LinAlg_Complete.pdf",
			"Data_Science/LinearAbridged.pdf",
			"Data_Science/LinearAlgebraPrimerConcepts.pdf",
			"Data_Science/ML Math.pdf",
			"Data_Science/MachineLearningSimplified_AndrewWolf.pdf",
			"Data_Science/Mastering_AI_Agents_eBook.pdf",
			"Data_Science/NNDesign.pdf",
			"Data_Science/Neural-Networks-from-Scratch-in-Python-techprofree.pdf",
			"Data_Science/PracticalStats2ndEdition.pdf",
			"Data_Science/RLAlgorithms.pdf",
			"Data_Science/RL_mathematical_foundation.pdf",
			"Data_Science/ReinforcementLearningIntroduction.pdf",
			"Data_Science/SQL_orelly3rdEdition.pdf",
			"Data_Science/StorytellingWithData_ColeNussbaumerKnaflic.pdf",
			"Data_Science/The-Quick-Python-Book.pdf",
			"Data_Science/TheElementsOfStatisticalLearning_ML.pdf",
			"Data_Science/andrewNG_MLnotes.pdf",
			"Data_Science/deep-learning-from-scratch-building-with-python-from-first-principles-1492041416-978-1492041412.pdf",
			"Data_Science/deep-learning-material-dept-ece-ase-blr-1.pdf",
			"Data_Science/deeplearningwithpython.pdf",
			"Data_Science/generative-deep-learning-teaching-machines-to-paint-write-compose-and-play-1492041947-978-1492041948_compress.pdf",
			"Data_Science/grokking-deep-learning.pdf",
			"Data_Science/grokking-deep-reinforcement-learning.pdf",
			"Data_Science/grokking_machine_learning.pdf",
			"Data_Science/linearAlgebra_orelly.pdf",
			"Data_Science/llm-book.pdf",
			"Data_Science/llm-finetuning-hndbook-AkshayPachaar.pdf",
			"Data_Science/math4ml.pdf",
		},
	},
	{
		Category: "cheatsheets",
		Paths: []string{
			"cheatsheets/Java_OOP-Cheat_Sheet_Edureka.pdf",
			"cheatsheets/Machine Learning - White BG.pdf",
			"cheatsheets/Pandas_Cheat_Sheet.pdf",
			"cheatsheets/linear_algebra_in_4_pages.pdf",
			"cheatsheets/refresher-algebra-calculus.pdf",
			"cheatsheets/refresher-probabilities-statistics.pdf",
			"cheatsheets/stats_cheatSheet.pdf",
			"cheatsheets/streamlit cheat sheet v1.0.pdf",
			"cheatsheets/super-cheatsheet-machine-learning.pdf",
		},
	},
	{
		Category: "programming_language",
		Paths: []string{
			"programming_language/Effective-Python-Brett-Slatkin.pdf",
			"programming_language/O'Reilly Learning Python (3rd Edition).pdf",
			"programming_language/python_crash_course_pdf.pdf",
		},
	},
	{
		Category: "questions",
		Paths: []string{
			"questions/100NumpyQuestions.pdf",
			"questions/AWS_Devops_Interview_Questions_and_Answers_scenario_based_1743649131.pdf",
			"questions/AmazonMLschool2025.pdf",
			"questions/OOPs in 40 Questions – Crack Interviews with Confidence.pdf",
			"questions/dmp-l4-data-analysis-sample-paper.pdf",
			"questions/mcq-on-data-analytics--5fb547866a5f67e73384f18c.pdf",
		},
	},
	{
		Category: "mechanical_engg",
		Paths: []string{
			"mechanical_engg/A_Textbook_of_Fluid_Mechanics___Hydraulic_Machines_By_R_K_Rajput___PDFDrive.com__.pdf",
			"mechanical_engg/Amitabha_Ghosh_and_Asok_Kumar_Mallik_-_Theory_of_Mechanisms_and_Machines__1998__Affiliated_East-West_Press_Private_Limited__-_libgen.li-3-compressed.pdf",
			"mechanical_engg/Design_of_Machine_Elements_Bhandari_2010.pdf",
			"mechanical_engg/INTERNAL COMBUSTION ENGINES by Ganesan (z-lib.org).pdf",
			"mechanical_engg/Machining_and_Machine_Tools__2ed_-_A._B._Chattopadhyay_-_Machining_and_Machine_Tools__2017__Wiley_India_Pvt._Ltd.__-_libgen.li.pdf",
		},
	},
	{
		Category: "common",
		Paths:    []string{"common/thinkstats.pdf"},
	},
}

var ContributorBooks []ContributorBook

func init() {
	const repoBase = "https://gitlab.com/anikchand461/books"
	reDash := regexp.MustCompile(`[-_]+`)
	reSpace := regexp.MustCompile(`\s+`)
	reNonAlnum := regexp.MustCompile(`[^a-zA-Z0-9]+`)

	for _, group := range contribRawPaths {
		for _, fp := range group.Paths {
			parts := strings.Split(fp, "/")
			filename := parts[len(parts)-1]
			encodedSegs := make([]string, len(parts))
			for i, seg := range parts {
				encodedSegs[i] = url.PathEscape(seg)
			}
			encodedPath := strings.Join(encodedSegs, "/")
			readURL := repoBase + "/-/blob/main/" + encodedPath
			rawURL := repoBase + "/-/raw/main/" + encodedPath
			embedURL := "https://docs.google.com/gview?embedded=true&url=" + url.QueryEscape(rawURL)

			title := strings.TrimSuffix(filename, ".pdf")
			title = strings.TrimSuffix(title, ".PDF")
			title = strings.ReplaceAll(title, "___PDFDrive.com__", "")
			title = reDash.ReplaceAllString(title, " ")
			title = reSpace.ReplaceAllString(title, " ")
			title = strings.TrimSpace(title)

			thumbKey := strings.ToLower(strings.Trim(reNonAlnum.ReplaceAllString("cb-"+group.Category+"-"+filename, "-"), "-"))
			if len(thumbKey) > 64 {
				thumbKey = thumbKey[:64]
			}

			ContributorBooks = append(ContributorBooks, ContributorBook{
				ID:          "contrib-" + group.Category + "-" + filename,
				Title:       title,
				Filename:    filename,
				FilePath:    fp,
				Category:    group.Category,
				Contributor: "Anik Chand",
				ReadURL:     readURL,
				RawURL:      rawURL,
				EmbedURL:    embedURL,
				ThumbKey:    thumbKey,
			})
		}
	}
}
