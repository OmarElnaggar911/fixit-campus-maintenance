-- Runs automatically the first time the database container starts.
CREATE TABLE requests (
  id            SERIAL PRIMARY KEY,
  title         VARCHAR(100) NOT NULL,
  description   TEXT         NOT NULL,
  category      VARCHAR(20)  NOT NULL CHECK (category IN ('electrical','plumbing','network','furniture','cleaning','other')),
  location      VARCHAR(100) NOT NULL,
  priority      VARCHAR(10)  NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  reporter_name VARCHAR(60)  NOT NULL,
  status        VARCHAR(20)  NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved')),
  staff_note    TEXT         NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

INSERT INTO requests (title, description, category, location, priority, reporter_name, status, staff_note) VALUES
('Broken light in corridor', 'The ceiling light on the 2nd floor corridor flickers and turns off.', 'electrical', 'Building B, 2nd floor', 'medium', 'Sara Ali', 'open', ''),
('Water leak in restroom', 'The sink tap in the men restroom keeps leaking water on the floor.', 'plumbing', 'Building A, ground floor', 'high', 'Omar Hassan', 'in_progress', 'Plumber assigned.'),
('Wi-Fi not working in lab 3', 'No Wi-Fi signal at all inside computer lab 3 since yesterday.', 'network', 'Lab 3', 'high', 'Nour Mostafa', 'open', ''),
('Broken chair', 'Chair number 14 in lecture hall C has a broken leg.', 'furniture', 'Lecture Hall C', 'low', 'Youssef Adel', 'resolved', 'Chair replaced.'),
('Trash not collected', 'The bins near the cafeteria were not emptied this week.', 'cleaning', 'Cafeteria entrance', 'medium', 'Mariam Khaled', 'open', '');
