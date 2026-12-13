-- Reorganize the existing 54 C++ DSA lessons into the supplied eight chapters.
-- Lesson rows are updated by course-wide position, preserving their IDs, video
-- references, lesson type, content, and publication flags.
-- This script targets the confirmed slug dsa-in-cpp and requires exactly 54
-- existing lesson rows. It raises an error and rolls back if counts differ.

begin;

create temporary table cpp_dsa_outline_input (
  module_position integer not null,
  module_title text not null,
  topic_position integer not null,
  topic_title text not null
) on commit drop;

insert into cpp_dsa_outline_input
  (module_position, module_title, topic_position, topic_title)
values
  (1, 'Programming Foundations', 1, 'Arrays'),
  (1, 'Programming Foundations', 2, 'Two-Dimensional Arrays (Matrices)'),
  (1, 'Programming Foundations', 3, 'Strings'),
  (1, 'Programming Foundations', 4, 'Vectors (STL)'),
  (1, 'Programming Foundations', 5, 'Time and Space Complexity'),

  (2, 'Problem-Solving Techniques', 6, 'Recursion'),
  (2, 'Problem-Solving Techniques', 7, 'Binary Search'),
  (2, 'Problem-Solving Techniques', 8, 'Sorting Algorithms'),
  (2, 'Problem-Solving Techniques', 9, 'Prefix Sum'),
  (2, 'Problem-Solving Techniques', 10, 'Sliding Window'),
  (2, 'Problem-Solving Techniques', 11, 'Bit Manipulation'),
  (2, 'Problem-Solving Techniques', 12, 'Mathematics and Prime Numbers'),

  (3, 'Linear Data Structures', 13, 'Singly Linked Lists'),
  (3, 'Linear Data Structures', 14, 'Doubly Linked Lists'),
  (3, 'Linear Data Structures', 15, 'Stacks'),
  (3, 'Linear Data Structures', 16, 'Stack Problems'),
  (3, 'Linear Data Structures', 17, 'Infix, Prefix and Postfix Expressions'),
  (3, 'Linear Data Structures', 18, 'Queues'),
  (3, 'Linear Data Structures', 19, 'Deques'),
  (3, 'Linear Data Structures', 20, 'Circular Queues'),

  (4, 'Non-Linear Data Structures', 21, 'Binary Trees'),
  (4, 'Non-Linear Data Structures', 22, 'Binary Search Trees (BST)'),
  (4, 'Non-Linear Data Structures', 23, 'Heaps and Priority Queues'),
  (4, 'Non-Linear Data Structures', 24, 'Hashing (Set and Map)'),

  (5, 'Dynamic Programming', 25, 'Introduction to Dynamic Programming'),
  (5, 'Dynamic Programming', 26, 'Basic Dynamic Programming'),
  (5, 'Dynamic Programming', 27, '1D and Grid DP'),
  (5, 'Dynamic Programming', 28, 'Coin Change Problems'),
  (5, 'Dynamic Programming', 29, 'Classical Dynamic Programming'),
  (5, 'Dynamic Programming', 30, 'Advanced Dynamic Programming'),
  (5, 'Dynamic Programming', 31, 'Sequence and String DP'),
  (5, 'Dynamic Programming', 32, 'Probability and Assignment DP'),
  (5, 'Dynamic Programming', 33, 'Bitmask Dynamic Programming'),

  (6, 'Advanced Problem-Solving Algorithms', 34, 'Greedy Algorithms'),
  (6, 'Advanced Problem-Solving Algorithms', 35, 'Backtracking'),
  (6, 'Advanced Problem-Solving Algorithms', 36, 'Segment Trees'),

  (7, 'Graph Algorithms', 37, 'Graph Fundamentals'),
  (7, 'Graph Algorithms', 38, 'Graph Representation'),
  (7, 'Graph Algorithms', 39, 'Breadth-First Search (BFS)'),
  (7, 'Graph Algorithms', 40, 'Depth-First Search (DFS)'),
  (7, 'Graph Algorithms', 41, 'Grid-Based Graph Problems'),
  (7, 'Graph Algorithms', 42, 'Disjoint Set Union (DSU)'),
  (7, 'Graph Algorithms', 43, 'Topological Sorting'),
  (7, 'Graph Algorithms', 44, 'Minimum Spanning Tree (Prim''s and Kruskal''s Algorithms)'),
  (7, 'Graph Algorithms', 45, 'Shortest Path Algorithms'),
  (7, 'Graph Algorithms', 46, 'Advanced Graph Problems'),
  (7, 'Graph Algorithms', 47, 'General Trees'),

  (8, 'Development Tools', 48, 'Git and GitHub Fundamentals'),
  (8, 'Development Tools', 49, 'Version Control'),
  (8, 'Development Tools', 50, 'Repository Management'),
  (8, 'Development Tools', 51, 'Commits and Branches'),
  (8, 'Development Tools', 52, 'Merging'),
  (8, 'Development Tools', 53, 'Push, Pull and Clone'),
  (8, 'Development Tools', 54, 'GitHub Workflow');

do $$
declare
  v_course_id uuid;
  v_course_count integer;
  v_lesson_count integer;
  v_updated_lesson_count integer;
begin
  select count(*), (array_agg(c.id))[1]
    into v_course_count, v_course_id
  from public.courses c
  where c.slug = 'dsa-in-cpp';

  if v_course_count <> 1 then
    raise exception
      'Expected exactly one course with slug dsa-in-cpp; found %.',
      v_course_count;
  end if;

  select count(*)
    into v_lesson_count
  from public.lectures l
  where l.course_id = v_course_id;

  if v_lesson_count <> 54 then
    raise exception
      'Expected exactly 54 existing lessons for dsa-in-cpp; found %. No outline changes were applied.',
      v_lesson_count;
  end if;

  -- Move current chapters out of the target position range to avoid position
  -- collisions while rebuilding the eight supplied module rows.
  update public.chapters ch
  set position = ch.position + 1000,
      updated_at = now()
  where ch.course_id = v_course_id;

  insert into public.chapters (course_id, title, description, position)
  select v_course_id, modules.module_title, '', modules.module_position
  from (
    select distinct module_position, module_title
    from cpp_dsa_outline_input
  ) as modules
  order by modules.module_position;

  update public.lectures l
  set title = outline.topic_title,
      chapter_id = ch.id
  from cpp_dsa_outline_input outline
  join public.chapters ch
    on ch.course_id = v_course_id
   and ch.position = outline.module_position
  where l.course_id = v_course_id
    and l.position = outline.topic_position;

  get diagnostics v_updated_lesson_count = row_count;

  if v_updated_lesson_count <> 54 then
    raise exception
      'Expected to update 54 lessons, but updated %. The transaction will roll back.',
      v_updated_lesson_count;
  end if;

  -- All existing lessons now point to the newly created chapter rows.
  delete from public.chapters ch
  where ch.course_id = v_course_id
    and ch.position >= 1000;
end;
$$;

commit;
