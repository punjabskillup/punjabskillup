-- Create the Applied AI & ML Essentials outline from the supplied curriculum.
-- With zero existing lessons, this creates 100 unpublished text-lesson
-- placeholders with no fabricated lesson content or video references.
-- With exactly 100 existing lessons, it reuses the rows by course-wide
-- position, preserving IDs, media, content, lesson types, and publish flags.
-- Any other count aborts and rolls back.
-- Review the preview query first, then run the full script in Supabase SQL Editor.

-- Preview the target course and current lesson count before applying changes.
select
  c.id,
  c.slug,
  c.title,
  count(l.id) as existing_lesson_rows
from public.courses c
left join public.lectures l on l.course_id = c.id
where c.slug = 'applied-ai-and-ml-essentials'
group by c.id, c.slug, c.title;

begin;

create temporary table applied_ai_outline_input (
  module_position integer not null,
  module_title text not null,
  topic_position integer not null,
  topic_title text not null
) on commit drop;

insert into applied_ai_outline_input
  (module_position, module_title, topic_position, topic_title)
values
  (1, 'Python & Development Foundations', 1, 'Python Fundamentals'),
  (1, 'Python & Development Foundations', 2, 'Jupyter Notebook'),
  (1, 'Python & Development Foundations', 3, 'Development Environment Setup'),
  (1, 'Python & Development Foundations', 4, 'Coding Fluency'),
  (1, 'Python & Development Foundations', 5, 'Control Flow'),
  (1, 'Python & Development Foundations', 6, 'Git and GitHub'),
  (1, 'Python & Development Foundations', 7, 'Version Control in Teams'),
  (1, 'Python & Development Foundations', 8, 'Packaging and Environment Management'),

  (2, 'Mathematics for AI & Data Science', 9, 'Vector Algebra with NumPy'),
  (2, 'Mathematics for AI & Data Science', 10, 'NumPy Operations and Advanced Tools'),
  (2, 'Mathematics for AI & Data Science', 11, 'Numerical Code Optimization'),
  (2, 'Mathematics for AI & Data Science', 12, 'Matrices and Image Processing'),
  (2, 'Mathematics for AI & Data Science', 13, 'Linear Algebra Applications'),
  (2, 'Mathematics for AI & Data Science', 14, 'Calculus and Statistics'),
  (2, 'Mathematics for AI & Data Science', 15, 'Automatic Differentiation'),
  (2, 'Mathematics for AI & Data Science', 16, 'Statistical Testing'),

  (3, 'Data Analysis & Visualization', 17, 'Pandas Fundamentals'),
  (3, 'Data Analysis & Visualization', 18, 'Data Wrangling'),
  (3, 'Data Analysis & Visualization', 19, 'Data Collection and Cleaning'),
  (3, 'Data Analysis & Visualization', 20, 'Exploratory Data Analysis (EDA)'),
  (3, 'Data Analysis & Visualization', 21, 'Statistical Tests'),
  (3, 'Data Analysis & Visualization', 22, 'Data Storytelling'),
  (3, 'Data Analysis & Visualization', 23, 'Data Visualization'),
  (3, 'Data Analysis & Visualization', 24, 'Dashboard Development'),
  (3, 'Data Analysis & Visualization', 25, 'Data Quality Pipelines'),
  (3, 'Data Analysis & Visualization', 26, 'Web Scraping'),

  (4, 'Machine Learning Fundamentals', 27, 'History and Foundations of AI'),
  (4, 'Machine Learning Fundamentals', 28, 'AI Ecosystem and Modern AI Stacks'),
  (4, 'Machine Learning Fundamentals', 29, 'Introduction to Machine Learning'),
  (4, 'Machine Learning Fundamentals', 30, 'ML Metrics and Evaluation'),
  (4, 'Machine Learning Fundamentals', 31, 'Model Training'),
  (4, 'Machine Learning Fundamentals', 32, 'Model Debugging'),
  (4, 'Machine Learning Fundamentals', 33, 'ML Workflows and Pipelines'),
  (4, 'Machine Learning Fundamentals', 34, 'Reproducible Pipelines'),
  (4, 'Machine Learning Fundamentals', 35, 'Regression Algorithms'),
  (4, 'Machine Learning Fundamentals', 36, 'Linear and Polynomial Regression'),
  (4, 'Machine Learning Fundamentals', 37, 'Logistic Regression'),
  (4, 'Machine Learning Fundamentals', 38, 'Regularization and Hyperparameter Tuning'),
  (4, 'Machine Learning Fundamentals', 39, 'Decision Trees'),
  (4, 'Machine Learning Fundamentals', 40, 'Ensemble Learning'),
  (4, 'Machine Learning Fundamentals', 41, 'Random Forest'),
  (4, 'Machine Learning Fundamentals', 42, 'Gradient Boosting Machines (GBM)'),
  (4, 'Machine Learning Fundamentals', 43, 'XGBoost'),
  (4, 'Machine Learning Fundamentals', 44, 'Model Stacking'),

  (5, 'Advanced Machine Learning', 45, 'K-Means Clustering'),
  (5, 'Advanced Machine Learning', 46, 'DBSCAN'),
  (5, 'Advanced Machine Learning', 47, 'Dimensionality Reduction'),
  (5, 'Advanced Machine Learning', 48, 'Anomaly Detection'),
  (5, 'Advanced Machine Learning', 49, 'Fraud Detection'),
  (5, 'Advanced Machine Learning', 50, 'Neural Network Fundamentals'),
  (5, 'Advanced Machine Learning', 51, 'PyTorch Training'),
  (5, 'Advanced Machine Learning', 52, 'Model Profiling and Debugging'),
  (5, 'Advanced Machine Learning', 53, 'Model Optimization'),
  (5, 'Advanced Machine Learning', 54, 'Image Augmentation'),
  (5, 'Advanced Machine Learning', 55, 'TensorBoard'),
  (5, 'Advanced Machine Learning', 56, 'Transfer Learning'),
  (5, 'Advanced Machine Learning', 57, 'Convolutional Neural Networks (CNN)'),
  (5, 'Advanced Machine Learning', 58, 'Object Detection'),

  (6, 'Natural Language Processing & Generative AI', 59, 'Large Language Model (LLM) Fundamentals'),
  (6, 'Natural Language Processing & Generative AI', 60, 'Tokenization'),
  (6, 'Natural Language Processing & Generative AI', 61, 'Hugging Face'),
  (6, 'Natural Language Processing & Generative AI', 62, 'Memory-Efficient Inference'),
  (6, 'Natural Language Processing & Generative AI', 63, 'Transformers and BERT'),
  (6, 'Natural Language Processing & Generative AI', 64, 'Text Pipeline Engineering'),
  (6, 'Natural Language Processing & Generative AI', 65, 'LLM Internals and Scaling'),
  (6, 'Natural Language Processing & Generative AI', 66, 'Interpreting Transformers'),
  (6, 'Natural Language Processing & Generative AI', 67, 'Fine-Tuning LLMs'),
  (6, 'Natural Language Processing & Generative AI', 68, 'Parameter-Efficient Fine-Tuning (PEFT)'),
  (6, 'Natural Language Processing & Generative AI', 69, 'Prompt Engineering'),
  (6, 'Natural Language Processing & Generative AI', 70, 'Prompt Security and Red Teaming'),
  (6, 'Natural Language Processing & Generative AI', 71, 'Guardrails and Monitoring'),
  (6, 'Natural Language Processing & Generative AI', 72, 'Diffusion Model Fine-Tuning'),

  (7, 'RAG, AI Agents & Deployment', 73, 'Vector Databases'),
  (7, 'RAG, AI Agents & Deployment', 74, 'Retrieval-Augmented Generation (RAG)'),
  (7, 'RAG, AI Agents & Deployment', 75, 'Building RAG Pipelines'),
  (7, 'RAG, AI Agents & Deployment', 76, 'RAG Evaluation and Optimization'),
  (7, 'RAG, AI Agents & Deployment', 77, 'Distributed Embeddings'),
  (7, 'RAG, AI Agents & Deployment', 78, 'RAG at Scale with Spark'),
  (7, 'RAG, AI Agents & Deployment', 79, 'AI Agents with LangGraph'),
  (7, 'RAG, AI Agents & Deployment', 80, 'Building Autonomous Agents'),
  (7, 'RAG, AI Agents & Deployment', 81, 'Agent Ethics and Safety'),
  (7, 'RAG, AI Agents & Deployment', 82, 'LLM APIs'),
  (7, 'RAG, AI Agents & Deployment', 83, 'Streamlit Applications'),
  (7, 'RAG, AI Agents & Deployment', 84, 'FastAPI Deployment'),
  (7, 'RAG, AI Agents & Deployment', 85, 'Model Containerization'),
  (7, 'RAG, AI Agents & Deployment', 86, 'Model Monitoring'),
  (7, 'RAG, AI Agents & Deployment', 87, 'Service Observability'),
  (7, 'RAG, AI Agents & Deployment', 88, 'Continuous Delivery for ML'),

  (8, 'MLOps, Production & Industry Projects', 89, 'Machine Learning Operations (MLOps)'),
  (8, 'MLOps, Production & Industry Projects', 90, 'ML Workflow Automation'),
  (8, 'MLOps, Production & Industry Projects', 91, 'Experiment Tracking'),
  (8, 'MLOps, Production & Industry Projects', 92, 'Model Serving'),
  (8, 'MLOps, Production & Industry Projects', 93, 'Production Monitoring'),
  (8, 'MLOps, Production & Industry Projects', 94, 'Continuous Delivery'),
  (8, 'MLOps, Production & Industry Projects', 95, 'Cost and Performance Optimization'),
  (8, 'MLOps, Production & Industry Projects', 96, 'Responsible AI'),
  (8, 'MLOps, Production & Industry Projects', 97, 'Industry Case Studies'),
  (8, 'MLOps, Production & Industry Projects', 98, 'Practical Projects'),
  (8, 'MLOps, Production & Industry Projects', 99, 'Reinforcement Learning'),
  (8, 'MLOps, Production & Industry Projects', 100, 'Final Capstone Project');

do $$
declare
  v_course_id uuid;
  v_course_count integer;
  v_lesson_count integer;
  v_updated_lesson_count integer;
  v_created_lesson_count integer;
begin
  select count(*), (array_agg(c.id))[1]
    into v_course_count, v_course_id
  from public.courses c
  where c.slug = 'applied-ai-and-ml-essentials';

  if v_course_count <> 1 then
    raise exception
      'Expected exactly one course with slug applied-ai-and-ml-essentials; found %.',
      v_course_count;
  end if;

  select count(*)
    into v_lesson_count
  from public.lectures l
  where l.course_id = v_course_id;

  if v_lesson_count not in (0, 100) then
    raise exception
      'Expected either 0 lessons to create outline placeholders or 100 lessons to preserve; found %. No outline changes were applied.',
      v_lesson_count;
  end if;

  if v_lesson_count = 0 then
    -- No lessons reference these chapters, so replace any empty outline rows.
    delete from public.chapters ch
    where ch.course_id = v_course_id;

    insert into public.chapters (course_id, title, description, position)
    select v_course_id, modules.module_title, '', modules.module_position
    from (
      select distinct module_position, module_title
      from applied_ai_outline_input
    ) as modules
    order by modules.module_position;

    insert into public.lectures (
      course_id,
      chapter_id,
      title,
      position,
      lesson_type,
      video_provider,
      video_ref,
      text_content,
      is_published,
      is_free
    )
    select
      v_course_id,
      ch.id,
      outline.topic_title,
      outline.topic_position,
      'text',
      null,
      null,
      null,
      false,
      false
    from applied_ai_outline_input outline
    join public.chapters ch
      on ch.course_id = v_course_id
     and ch.position = outline.module_position
    order by outline.topic_position;

    get diagnostics v_created_lesson_count = row_count;

    if v_created_lesson_count <> 100 then
      raise exception
        'Expected to create 100 outline lessons, but created %. The transaction will roll back.',
        v_created_lesson_count;
    end if;
  else
    update public.chapters ch
    set position = ch.position + 1000,
        updated_at = now()
    where ch.course_id = v_course_id;

    insert into public.chapters (course_id, title, description, position)
    select v_course_id, modules.module_title, '', modules.module_position
    from (
      select distinct module_position, module_title
      from applied_ai_outline_input
    ) as modules
    order by modules.module_position;

    update public.lectures l
    set title = outline.topic_title,
        chapter_id = ch.id
    from applied_ai_outline_input outline
    join public.chapters ch
      on ch.course_id = v_course_id
     and ch.position = outline.module_position
    where l.course_id = v_course_id
      and l.position = outline.topic_position;

    get diagnostics v_updated_lesson_count = row_count;

    if v_updated_lesson_count <> 100 then
      raise exception
        'Expected to update 100 lessons, but updated %. The transaction will roll back.',
        v_updated_lesson_count;
    end if;

    delete from public.chapters ch
    where ch.course_id = v_course_id
      and ch.position >= 1000;
  end if;
end;
$$;

commit;
