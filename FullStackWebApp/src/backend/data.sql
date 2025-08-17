-- Insert into users

INSERT INTO users (username, email, password_hash, isFriendListPublic ,bio) VALUES
('user1', 'user1@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', TRUE,  'Bio of user1'),
('user2', 'user2@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', FALSE, 'Bio of user2'),
('user3', 'user3@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', TRUE, 'Bio of user3'),
('user4', 'user4@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', TRUE, 'Bio of user4'),
('user5', 'user5@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', FALSE, 'Bio of user5'),
('user6', 'user6@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', TRUE, 'Bio of user6'),
('user7', 'user7@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', TRUE, 'Bio of user7'),
('user8', 'user8@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', FALSE, 'Bio of user8'),
('user9', 'user9@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', TRUE, 'Bio of user9'),
('user10', 'user10@example.com', '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', TRUE, 'Bio of user10'),
('admin', 'admin@admin.com',  '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', FALSE, ''),
('akki', 'akki@akki.com',     '$2b$10$C2Iby5vnMASbguKcQ0gTM.Msl6jQLkpqcdIZXgu7dwAfdT3tL2TT.', FALSE, '');

-- Insert into content (omit content_id to use SERIAL)
INSERT INTO content (title, description, category, genre) VALUES
('adityamovie', 'Description for Movie1', 'Movie', 'Action'),
('ankeeet', 'Description for ankeeet', 'Movie', 'Comedy'),
('TV Show1', 'Description for TV Show1', 'TV Show', 'Drama'),
('TV Show2', 'Description for TV Show2', 'TV Show', 'Sci-Fi'),
('Book1', 'Description for Book1', 'Book', 'Fantasy'),

('Book2', 'Description for Book2', 'Book', 'Mystery'),
('Music1', 'Description for Music1', 'Music', 'Pop'),
('Music2', 'Description for Music2', 'Music', 'Rock'),
('Game1', 'Description for Game1', 'Game', 'RPG'),
('Game2', 'Description for Game2', 'Game', 'Strategy'),

('Notseen1', 'Description for Book2', 'Book', 'Mystery'),
('Notseen2', 'Description for Music1', 'Music', 'Pop'),
('Notseen3', 'Description for Music2', 'Music', 'Rock'),
('Notseen4', 'Description for Game1', 'Game', 'RPG'),
('Notseen5', 'Description for Game2', 'Game', 'Strategy');

-- Insert into ratings
INSERT INTO ratings (username, content_id, rating, review_text) VALUES
('akki', 1, 8.5, 'Great action movie, loved it!'),
('akki', 2, 7.0, 'Funny but predictable.'),
('akki', 3, 9.0, 'Amazing show with great character development.'),
('akki', 4, 8.0, 'Sci-Fi at its best!'),
('akki', 5, 9.5, 'A must-read for fantasy lovers!'),

('akki', 6, 9.5, 'Interesting mystery but a bit slow.'),
('akki', 7, 9.5, 'Catchy tunes and great lyrics!'),
('akki', 8, 9.5, 'Rock music at its peak!'),
('akki', 9, 1, 'An immersive RPG experience.'),
('akki', 10, 1, 'Good strategy game but not my favorite.'),

('admin', 1, 2.5, 'Not my type of movie.'),
('admin', 2, 1.5, 'Hilarious!'),
('admin', 3, 3.5, 'Interesting plot but slow pacing.'),
('admin', 4, 10, 'Loved the special effects!'),
('admin', 5, 10, 'A bit cliché but enjoyable.'),

('admin', 6, 1.0, 'Great action movie, loved it!'),
('admin', 7, 1.0, 'Funny but predictable.'),
('admin', 8, 1.0, 'Amazing show with great character development.'),
('admin', 9, 10.0, 'Sci-Fi at its best!'),
('admin', 10, 10.0, 'A must-read for fantasy lovers!'),

('user1', 1, 8.5, 'Great action movie, loved it!'),
('user1', 2, 7.0, 'Funny but predictable.'),
('user1', 3, 9.0, 'Amazing show with great character development.'),
('user1', 4, 8.0, 'Sci-Fi at its best!'),
('user1', 5, 9.5, 'A must-read for fantasy lovers!');

-- Insert into friendships
INSERT INTO friendships (username, friend) VALUES
('user1', 'user2'),
('user1', 'user3'),
('user2', 'user4'),
('user3', 'user5'),
('user4', 'user6'),
('user5', 'user7'),
('user6', 'user8'),
('user7', 'user9'),
('user8', 'user10'),
('user9', 'user1'),
('akki', 'user1'),
('akki', 'user2'),
('akki', 'user3'),
('akki', 'user4'),
('akki', 'user5');

INSERT INTO friend_requests (sender_username, receiver_username) VALUES
('akki', 'user6'),
('akki', 'user7'),
('akki', 'user8'),
('user9', 'akki'),
('user10', 'akki');


-- Insert into lists
INSERT INTO lists (username, list_name, is_public) VALUES
('user1', 'Action Movies', TRUE),
('user2', 'Comedy Movies', TRUE),
('user3', 'Sci-Fi Shows', FALSE),
('user4', 'Fantasy Books', TRUE),
('user5', 'Mystery Books', FALSE),
('user6', 'Rock Music', TRUE),
('user7', 'Pop Music', TRUE),
('user8', 'RPG Games', FALSE),
('user9', 'Strategy Games', TRUE),
('user10', 'Top Rated Movies', TRUE);

-- Insert into list_items (omit list_id to let SERIAL work)
INSERT INTO list_items (list_name, content_id, username) VALUES
('Action Movies', 2, 'user1'),
('Comedy Movies', 3, 'user2'),
('Sci-Fi Shows', 5, 'user3'),
('Fantasy Books', 6, 'user4'),
('Mystery Books', 7, 'user5'),
('Rock Music', 9, 'user6'),
('Pop Music', 8, 'user7'),
('RPG Games', 10, 'user8'),
('Strategy Games', 1, 'user9'),
('Top Rated Movies', 2, 'user10');


-- data.sql: Sample discussion_threads data for content_id 1 to 10

INSERT INTO discussion_threads (content_id, title, body, created_by, created_at) VALUES
(1, 'Best Scenes in Content 1', 'Lets discuss the most memorable scenes in Content 1.', 'user1', NOW() - INTERVAL '1 day'),
(1, 'Plot Twists in Content 1', 'What plot twists surprised you the most?', 'user2', NOW() - INTERVAL '2 days'),
(1, 'Favorite Character', 'Who is your favorite character and why?', 'user3', NOW() - INTERVAL '3 days'),
(1, 'Soundtrack Discussion', 'How did you like the soundtrack?', 'user4', NOW() - INTERVAL '4 days'),
(1, 'Ending Explained', 'Lets analyze the ending together.', 'user5', NOW() - INTERVAL '5 days'),

(2, 'Content 2: First Impressions', 'Share your first thoughts after watching Content 2.', 'user6', NOW() - INTERVAL '1 day'),
(2, 'Best Episode', 'Which episode stood out for you?', 'user7', NOW() - INTERVAL '2 days'),
(2, 'Underrated Moments', 'Highlight some underrated moments.', 'user8', NOW() - INTERVAL '3 days'),
(2, 'Character Growth', 'Discuss the character development in Content 2.', 'user9', NOW() - INTERVAL '4 days'),
(2, 'Fan Theories', 'Share your wildest fan theories.', 'user10', NOW() - INTERVAL '5 days'),

(3, 'Content 3: Animation Quality', 'How do you rate the animation?', 'user1', NOW() - INTERVAL '1 day'),
(3, 'Best Fight Scene', 'Which fight scene was the best?', 'user2', NOW() - INTERVAL '2 days'),
(3, 'Emotional Moments', 'What made you cry or laugh?', 'user3', NOW() - INTERVAL '3 days'),
(3, 'Favorite Quote', 'Share your favorite quote from Content 3.', 'user4', NOW() - INTERVAL '4 days'),
(3, 'Sequel Expectations', 'What do you want in the sequel?', 'user5', NOW() - INTERVAL '5 days'),

(4, 'Content 4: Art Style', 'Discuss the unique art style of Content 4.', 'user6', NOW() - INTERVAL '1 day'),
(4, 'Best Villain', 'Who is the most compelling villain?', 'user7', NOW() - INTERVAL '2 days'),
(4, 'World Building', 'How immersive is the world?', 'user8', NOW() - INTERVAL '3 days'),
(4, 'Music Review', 'Your thoughts on the music?', 'user9', NOW() - INTERVAL '4 days'),
(4, 'Open Questions', 'What questions remain unanswered?', 'user10', NOW() - INTERVAL '5 days'),

(5, 'Content 5: Opening Scene', 'How did the opening grab your attention?', 'user1', NOW() - INTERVAL '1 day'),
(5, 'Most Relatable Character', 'Who did you relate to most?', 'user2', NOW() - INTERVAL '2 days'),
(5, 'Pacing Discussion', 'Discuss the pacing of the story.', 'user3', NOW() - INTERVAL '3 days'),
(5, 'Visual Effects', 'How were the visual effects?', 'user4', NOW() - INTERVAL '4 days'),
(5, 'Favorite Arc', 'Which arc was your favorite?', 'user5', NOW() - INTERVAL '5 days'),

(6, 'Content 6: Best Episode', 'Which episode is a must-watch?', 'user6', NOW() - INTERVAL '1 day'),
(6, 'Side Characters', 'Discuss the role of side characters.', 'user7', NOW() - INTERVAL '2 days'),
(6, 'Fan Art', 'Share or discuss fan art!', 'user8', NOW() - INTERVAL '3 days'),
(6, 'Hidden Details', 'Spot any hidden details or easter eggs?', 'user9', NOW() - INTERVAL '4 days'),
(6, 'Open Ending', 'What do you think of the open ending?', 'user10', NOW() - INTERVAL '5 days'),

(7, 'Content 7: Directors Vision', 'How did the directors vision shape the story?', 'user1', NOW() - INTERVAL '1 day'),
(7, 'Best Soundtrack', 'Vote for your favorite track.', 'user2', NOW() - INTERVAL '2 days'),
(7, 'Symbolism', 'Discuss the use of symbolism.', 'user3', NOW() - INTERVAL '3 days'),
(7, 'Favorite Pairing', 'Which character pairing do you ship?', 'user4', NOW() - INTERVAL '4 days'),
(7, 'Unexpected Twists', 'What twist shocked you the most?', 'user5', NOW() - INTERVAL '5 days'),

(8, 'Content 8: Best Animation', 'Which scene had the best animation?', 'user6', NOW() - INTERVAL '1 day'),
(8, 'Voice Acting', 'Your thoughts on the voice acting?', 'user7', NOW() - INTERVAL '2 days'),
(8, 'Story Structure', 'How did you like the story structure?', 'user8', NOW() - INTERVAL '3 days'),
(8, 'Favorite Location', 'What was your favorite setting?', 'user9', NOW() - INTERVAL '4 days'),
(8, 'Most Inspiring Moment', 'Share the most inspiring moment.', 'user10', NOW() - INTERVAL '5 days'),

(9, 'Content 9: Character Design', 'Discuss your favorite character designs.', 'user1', NOW() - INTERVAL '1 day'),
(9, 'Best Plotline', 'Which plotline did you enjoy the most?', 'user2', NOW() - INTERVAL '2 days'),
(9, 'Emotional Impact', 'How did this content impact you emotionally?', 'user3', NOW() - INTERVAL '3 days'),
(9, 'Rewatch Value', 'Would you rewatch this? Why or why not?', 'user4', NOW() - INTERVAL '4 days'),
(9, 'Funniest Scene', 'Share the funniest scene.', 'user5', NOW() - INTERVAL '5 days'),

(10, 'Content 10: Overall Review', 'Give your overall review.', 'user6', NOW() - INTERVAL '1 day'),
(10, 'Best Character Arc', 'Which character arc stood out?', 'user7', NOW() - INTERVAL '2 days'),
(10, 'Themes and Messages', 'Discuss the main themes.', 'user8', NOW() - INTERVAL '3 days'),
(10, 'Cliffhanger Discussion', 'What do you think about the cliffhanger?', 'user9', NOW() - INTERVAL '4 days'),
(10, 'Sequel Hopes', 'What are your hopes for a sequel?', 'user10', NOW() - INTERVAL '5 days');


-- Insert replies for Thread 1 (Deeply nested conversation)
INSERT INTO thread_replies (thread_id, parent_reply_id, body, created_by, created_at) VALUES
(1, NULL, 'I think the ending symbolizes the cycle of life', 'user1', NOW() - INTERVAL '1 hour'),
(1, 1, 'But what about the blue butterfly motif?', 'user4', NOW() - INTERVAL '50 minutes'),
(1, 2, 'The butterfly represents transformation', 'user8', NOW() - INTERVAL '40 minutes'),
(1, 3, 'Could it also be a reference to the director''s previous work?', 'user9', NOW() - INTERVAL '30 minutes'),
(1, 4, 'Absolutely! There''s a clear visual callback to "Metamorphosis"', 'user10', NOW() - INTERVAL '20 minutes');

-- Insert replies for Thread 2 (Wide branching discussion)
INSERT INTO thread_replies (thread_id, parent_reply_id, body, created_by, created_at) VALUES
(2, NULL, 'The cinematography in episode 5 was breathtaking', 'user2', NOW() - INTERVAL '2 hours'),
(2, 6, 'Especially the long tracking shot!', 'user5', NOW() - INTERVAL '1 hour 50 minutes'),
(2, 6, 'The color grading felt a bit off though', 'user6', NOW() - INTERVAL '1 hour 40 minutes'),
(2, 6, 'Does anyone know who the DP was?', 'user7', NOW() - INTERVAL '1 hour 30 minutes'),
(2, 9, 'It was user1 Smith, she also worked on...', 'user3', NOW() - INTERVAL '1 hour 20 minutes');

-- Insert replies for Thread 3 (Mixed depth structure)
INSERT INTO thread_replies (thread_id, parent_reply_id, body, created_by, created_at) VALUES
(3, NULL, 'The fight choreography was next level', 'user1', NOW() - INTERVAL '3 hours'),
(3, 11, 'The sword fight in the rain was iconic', 'user4', NOW() - INTERVAL '2 hours 50 minutes'),
(3, 12, 'The way they used the environment was brilliant', 'user8', NOW() - INTERVAL '2 hours 40 minutes'),
(3, 13, 'Did you notice the hidden meaning in their stance?', 'user9', NOW() - INTERVAL '2 hours 30 minutes'),
(3, 11, 'I preferred the hand-to-hand combat scenes', 'user10', NOW() - INTERVAL '2 hours 20 minutes');

-- Insert replies for Thread 4 (Simple two-level structure)
INSERT INTO thread_replies (thread_id, parent_reply_id, body, created_by, created_at) VALUES
(4, NULL, 'The world-building felt incredibly immersive', 'user2', NOW() - INTERVAL '4 hours'),
(4, 16, 'The attention to cultural details was amazing', 'user5', NOW() - INTERVAL '3 hours 50 minutes'),
(4, 16, 'But the economic system didn''t make sense', 'user6', NOW() - INTERVAL '3 hours 40 minutes'),
(4, 16, 'The map design deserves an award', 'user7', NOW() - INTERVAL '3 hours 30 minutes');

-- Insert replies for Thread 5 (Alternating users conversation)
INSERT INTO thread_replies (thread_id, parent_reply_id, body, created_by, created_at) VALUES
(5, NULL, 'The character development felt rushed in the final act', 'user3', NOW() - INTERVAL '5 hours'),
(5, 20, 'I disagree, they set it up from episode 2', 'user1', NOW() - INTERVAL '4 hours 50 minutes'),
(5, 21, 'But the relationship with the mentor needed more screen time', 'user4', NOW() - INTERVAL '4 hours 40 minutes'),
(5, 22, 'The actor mentioned this in the behind-the-scenes', 'user8', NOW() - INTERVAL '4 hours 30 minutes'),
(5, 23, 'Here''s the interview link where they talk about it', 'user9', NOW() - INTERVAL '4 hours 20 minutes');
