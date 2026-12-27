export interface FormationCourse {
  id: string;
  title: string;
  description: string | null;
  status: 'draft' | 'published' | 'archived';
  access_mode: 'free' | 'paid' | 'restricted';
  slug: string;
  source_repository: string | null;
  institutional_review?: boolean;
  source_root: string | null;
}

export interface FormationModule {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  position: number;
  status: 'draft' | 'published' | 'archived';
  slug: string;
  source_path: string | null;
}

export interface FormationLesson {
  id: string;
  module_id: string;
  course_id: string;
  title: string;
  slug: string | null;
  kind: 'content' | 'reading' | 'activity' | 'private_tool' | 'supplemental';
  source_path: string | null;
  is_required: boolean;
}

export interface FormationAssessment {
  id: string;
  course_id: string;
  module_id: string | null;
  title: string;
  slug: string | null;
  source_path: string | null;
  passing_score: number | null;
  is_required: boolean;
}

export interface CourseProgress {
  completedModules: number;
  totalModules: number;
  percent: number;
  accredited: boolean;
}

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  options: Array<{ key: string; text: string }>;
}

export interface AssessmentFeedbackItem {
  id: string;
  correct: boolean;
  selected: string | null;
  explanation: string | null;
}
