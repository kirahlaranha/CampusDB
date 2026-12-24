-- CampusDB Milestone 1B Seed Data
-- 11 research-backed MIT Manipal organizations from src/lib/data.ts
-- Source: research/deep-research-report.md and research/ListOf StudentGroupsatMITmanipal.md
-- All records marked as sample data (is_sample = true) and publication_ready = true
-- NOT official MIT/MAHE registry - development sandbox only
--
-- IMPORTANT: publication_ready = true ensures existing 11 organizations remain publicly readable
-- under the new RLS policy (Public read published organizations)

-- Insert classifications first
INSERT INTO public.classifications (key_name, label, description) VALUES
  ('all', 'All Organizations', 'All student organizations at MIT Manipal'),
  ('chapter', 'Student Chapter', 'National or regional professional association student chapters'),
  ('cultural', 'Cultural Club', 'Arts, music, performance, and creative expression'),
  ('project', 'Major Student Project', 'Interdisciplinary student-led technical build and competition teams'),
  ('technical', 'Technical Club', 'Engineering, computing, and applied technology groups'),
  ('sports', 'Sports Club', 'Athletic, fitness, and outdoor activity groups')
ON CONFLICT (key_name) DO NOTHING;

-- Insert organizations with explicit UUIDs for reproducible relationships
-- ACM Manipal Student Chapter
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  '11111111-1111-1111-1111-111111111111',
  'acm-manipal',
  'ACM Manipal Student Chapter',
  'ACM Manipal',
  'COMPUTING • STUDENT CHAPTER',
  'Student Chapter',
  'Official student chapter of the Association for Computing Machinery at MIT Manipal, fostering technical learning, coding culture, and scientific computing.',
  'The ACM Manipal Student Chapter operates under the Association for Computing Machinery. It provides students with computing resources, technical workshops, hackathons, and guest lectures. The chapter serves as both an internationally affiliated professional chapter and an active technical body within the MIT Manipal student ecosystem.',
  ARRAY['Computer Science', 'Algorithms', 'Software Development', 'Competitive Programming', 'Technical Workshops'],
  'MIT Manipal Ingenuity Student Club Compendium & ACM Student Chapter Directory',
  'acm.manipal@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Officially recognized professional student chapter at MIT Manipal',
    'Documented in annual Ingenuity student organization compendia',
    'Coordinates technical competitions and peer learning sessions'
  ],
  '2026-09-15T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- IEEE Antennas & Propagation Society Student Branch Chapter
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  '22222222-2222-2222-2222-222222222222',
  'ieee-aps',
  'IEEE Antennas & Propagation Society Student Branch Chapter',
  'IEEE AP-S',
  'ANTENNAS • APPLIED ELECTROMAGNETICS',
  'Student Chapter',
  'Specialized IEEE student branch chapter at MIT Manipal dedicated to antennas, propagation, RF engineering, and electromagnetic theory.',
  'The IEEE Antennas and Propagation Society (AP-S) Student Branch Chapter at MIT Manipal connects undergraduate and postgraduate students with research and practical applications in RF systems, antenna design, and wireless propagation. It conducts specialized seminars, simulation workshops, and technical talks.',
  ARRAY['Antenna Design', 'Radio Frequency (RF)', 'Electromagnetic Theory', 'Wireless Communications', 'Microwave Engineering'],
  'MIT Manipal Student Welfare Club Directory & IEEE Student Branch Records',
  'ieee.aps@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Specialized technical chapter under IEEE Student Branch Manipal',
    'Focuses on applied electromagnetics and telecommunications engineering'
  ],
  '2026-09-20T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- Aaina Dramatics
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  '33333333-3333-3333-3333-333333333333',
  'aaina-dramatics',
  'Aaina Dramatics',
  'AAINA',
  'THEATRE • DRAMATICS • STAGE',
  'Cultural Club',
  'MIT Manipal''s premier student theatre society, staging full-length plays, street plays (Nukkad Natak), and theatrical productions.',
  'Aaina Dramatics is one of the most prominent cultural organizations on campus, known for performing hard-hitting street plays and elaborate proscenium productions. The club trains students in stage acting, scriptwriting, stage management, lighting, and sound design, and represents MIT Manipal at nationwide cultural fests.',
  ARRAY['Proscenium Theatre', 'Street Theatre (Nukkad Natak)', 'Scriptwriting', 'Stage Direction', 'Production Design'],
  'MIT Student Council Cultural Directory & Campus Cultural Records',
  'aaina.mit@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Established student dramatics society at MIT Manipal',
    'Participates regularly in inter-university cultural fests and campus events'
  ],
  '2026-09-10T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- Artpod
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  '44444444-4444-4444-4444-444444444444',
  'artpod',
  'Artpod',
  'ARTPOD',
  'FINE ARTS • ILLUSTRATION • DESIGN',
  'Cultural Club',
  'Creative arts collective at MIT Manipal providing a collaborative space for painters, illustrators, digital artists, and sculptors.',
  'Artpod brings together students with a passion for visual expression. The club organizes campus exhibitions, live sketching drives, workshops on various painting techniques, and digital art installations, collaborating with major campus events and festivals.',
  ARRAY['Painting & Sketching', 'Digital Illustration', 'Visual Design', 'Art Exhibitions', 'Calligraphy'],
  'MIT Student Council Cultural Club Registry',
  'artpod.mit@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Recognized student arts organization under Student Welfare coordination',
    'Hosts annual art displays and collaborative creative workshops'
  ],
  '2026-09-12T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- Manga & Anime Club
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  '55555555-5555-5555-5555-555555555555',
  'manga-anime-club',
  'Manga & Anime Club',
  'MAC',
  'ANIMATION • MANGA • POP CULTURE',
  'Cultural Club',
  'Student cultural club dedicated to Japanese animation, manga literature, character design, and associated popular culture.',
  'The Manga & Anime Club (MAC) at MIT Manipal provides an open community for enthusiasts of Japanese animation, graphic novels, and illustration. The club hosts regular screenings, trivia sessions, art and cosplay showcases, and creative discussions.',
  ARRAY['Anime Appreciation', 'Manga Literature', 'Character Design', 'Pop Culture Discussions', 'Cosplay Showcase'],
  'MIT Student Council Non-Technical & Cultural Clubs Listing',
  'mac.mit@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Active cultural community organization at MIT Manipal',
    'Coordinates student interest groups in Japanese visual media'
  ],
  '2026-09-18T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- Formula Manipal
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  '66666666-6666-6666-6666-666666666666',
  'formula-manipal',
  'Formula Manipal',
  'FORMULA MANIPAL',
  'FORMULA STUDENT • EV & DRIVERLESS',
  'Major Student Project',
  'MIT Manipal''s flagship student racing team that designs, manufactures, and tests open-wheel Formula Student race cars for global competitions.',
  'Formula Manipal is one of MAHE''s oldest and most decorated Major Student Projects. Having evolved across combustion, electric, and autonomous/driverless vehicle platforms, the team competes internationally at events like Formula Student Germany, Austria, and Czech Republic, as well as Formula Bharat in India.',
  ARRAY['Chassis & Aerodynamics', 'Powertrain & Battery Systems', 'Vehicle Dynamics', 'Autonomous Driving Systems', 'Embedded Telemetry'],
  'Official MIT Manipal Major Student Projects Portfolio & MAHE Institutional Coverage',
  'formula.manipal@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Officially recognized Major Student Project at MIT Manipal',
    'Multi-subsystem engineering structure across mechanical, electrical, and computing domains',
    'Documented progression from internal combustion to electric and driverless vehicle platforms'
  ],
  '2026-09-25T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- AeroMIT
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  '77777777-7777-7777-7777-777777777777',
  'aeromit',
  'AeroMIT',
  'AEROMIT',
  'UAV • AEROMODELLING • DRONES',
  'Major Student Project',
  'Interdisciplinary Major Student Project dedicated to aeromodelling, autonomous unmanned aerial systems (UAS), and competition drone development.',
  'AeroMIT comprises over 30 interdisciplinary undergraduate students working on fixed-wing, multi-rotor, and hybrid UAV platforms. The team represents MIT Manipal at international aeromodelling and drone challenges such as the SAE Aero Design competition in the United States.',
  ARRAY['Aerodynamics & CFD', 'Composite Structural Fabrication', 'Avionics & Autopilot Systems', 'Propulsion Testing', 'Autonomous Path Planning'],
  'Official MIT Manipal Major Student Projects Directory',
  'aeromit@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Officially recognized Major Student Project at MIT Manipal',
    'Team of over 30 interdisciplinary engineering students',
    'Structured into 4 core technical subsystems: Aerodynamics, Structural Design, Avionics, and Propulsion'
  ],
  '2026-09-22T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- Project MANAS
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  '88888888-8888-8888-8888-888888888888',
  'project-manas',
  'Project MANAS',
  'PROJECT MANAS',
  'AUTONOMOUS GROUND VEHICLES • AI',
  'Major Student Project',
  'Undergraduate AI and robotics team developing autonomous ground vehicles, perception pipelines, and self-driving technologies.',
  'Founded in 2014, Project MANAS aims to build state-of-the-art autonomous mobility systems. The team developed India''s first self-driving electric car prototype and consistently competes at the Intelligent Ground Vehicle Competition (IGVC) in Michigan, USA. Supervised by two Faculty Advisors, the team operates across perception, motion planning, and mechanical actuation.',
  ARRAY['Computer Vision & LiDAR', 'Deep Learning & Sensor Fusion', 'Path Planning & SLAM', 'Drive-by-Wire Control', 'Mobile Robotics'],
  'Official MIT Manipal Major Student Projects Directory & Research Compendium',
  'project.manas@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Officially recognized Major Student Project at MIT Manipal',
    'Faculty oversight provided by two designated Faculty Advisors',
    'Regular participant and top finisher at international IGVC competitions'
  ],
  '2026-09-28T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- Team Manipal Racing
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  '99999999-9999-9999-9999-999999999999',
  'team-manipal-racing',
  'Team Manipal Racing',
  'TEAM MANIPAL RACING',
  'BAJA SAE • OFF-ROAD ALL-TERRAIN',
  'Major Student Project',
  'Student automotive team designing, fabricating, and racing all-terrain vehicles (ATVs) for national and international BAJA SAE competitions.',
  'Team Manipal Racing (TMR) is MIT Manipal''s official BAJA SAE team. The team engineers rugged off-road single-seater vehicles engineered to endure harsh terrain, rock crawls, and endurance trials. The team is organized into seven distinct technical and operational subsystems.',
  ARRAY['Roll Cage & Ergonomics', 'Suspension Dynamics', 'Powertrain & Transmission', 'Braking Systems', 'Data Acquisition'],
  'Official MIT Manipal Major Student Projects Documentation',
  'tmr.mit@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Officially recognized Major Student Project at MIT Manipal',
    'Organized into 7 named technical subsystems',
    'Competes annually in BAJA SAE events across endurance and static design challenges'
  ],
  '2026-09-24T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- Cryptonite
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'cryptonite',
  'Cryptonite',
  'CRYPTONITE',
  'CYBERSECURITY • ETHICAL HACKING • CTF',
  'Major Student Project',
  'MIT Manipal''s premier student technical project team focused on offensive and defensive cybersecurity, CTF challenges, and vulnerability research.',
  'Cryptonite represents MIT Manipal in competitive cybersecurity and Capture The Flag (CTF) tournaments worldwide. The team engages in vulnerability research, cryptographic protocol analysis, binary exploitation, reverse engineering, and web security education.',
  ARRAY['Binary Exploitation', 'Cryptography', 'Reverse Engineering', 'Web Security', 'Digital Forensics'],
  'Official MIT Manipal Major Student Projects Registry',
  'cryptonite.mit@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Officially recognized Major Student Project at MIT Manipal',
    'Active participant in national and international cybersecurity CTF tournaments'
  ],
  '2026-09-26T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- SolarMobil
INSERT INTO public.organizations (
  id, slug, name, mark, tag, classification_display, description, about,
  focus_areas, source_info, contact, website, verified_facts, updated_date, is_sample, publication_ready
) VALUES (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'solarmobil',
  'SolarMobil',
  'SOLARMOBIL',
  'SOLAR ELECTRIC VEHICLE • CLEAN ENERGY',
  'Major Student Project',
  'Student project team pioneering clean mobility by designing and fabricating bespoke solar-powered electric vehicles.',
  'SolarMobil is MIT Manipal''s student research team dedicated to harnessing solar energy for passenger mobility. The team engineers ultra-aerodynamic solar cars with custom solar photovoltaic arrays, lightweight composite bodies, and advanced battery management systems for global solar challenges.',
  ARRAY['Solar Photovoltaics', 'Battery Management (BMS)', 'Aerodynamic Simulation', 'Carbon-Composite Monocoque', 'Energy Efficiency'],
  'Official MIT Manipal Major Student Projects Directory',
  'solarmobil.mit@manipal.edu',
  'https://www.manipal.edu/mit/why/student-life/student-clubs.html',
  ARRAY[
    'Officially recognized Major Student Project at MIT Manipal',
    'Focused on sustainable solar-electric automotive engineering'
  ],
  '2026-09-23T12:00:00Z',
  true,
  TRUE
) ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  mark = EXCLUDED.mark,
  tag = EXCLUDED.tag,
  classification_display = EXCLUDED.classification_display,
  description = EXCLUDED.description,
  about = EXCLUDED.about,
  focus_areas = EXCLUDED.focus_areas,
  source_info = EXCLUDED.source_info,
  contact = EXCLUDED.contact,
  website = EXCLUDED.website,
  verified_facts = EXCLUDED.verified_facts,
  updated_date = EXCLUDED.updated_date,
  is_sample = EXCLUDED.is_sample,
  publication_ready = EXCLUDED.publication_ready;

-- Link organizations to classifications
INSERT INTO public.organization_classifications (organization_id, classification_id)
SELECT o.id, c.id
FROM public.organizations o
JOIN public.classifications c ON (
  (o.slug = 'acm-manipal' AND c.key_name = 'chapter') OR
  (o.slug = 'ieee-aps' AND c.key_name = 'chapter') OR
  (o.slug = 'aaina-dramatics' AND c.key_name = 'cultural') OR
  (o.slug = 'artpod' AND c.key_name = 'cultural') OR
  (o.slug = 'manga-anime-club' AND c.key_name = 'cultural') OR
  (o.slug = 'formula-manipal' AND c.key_name = 'project') OR
  (o.slug = 'aeromit' AND c.key_name = 'project') OR
  (o.slug = 'project-manas' AND c.key_name = 'project') OR
  (o.slug = 'team-manipal-racing' AND c.key_name = 'project') OR
  (o.slug = 'cryptonite' AND c.key_name = 'project') OR
  (o.slug = 'solarmobil' AND c.key_name = 'project')
)
ON CONFLICT DO NOTHING;