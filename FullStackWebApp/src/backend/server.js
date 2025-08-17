require('dotenv').config();


const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);


const os = require('os');

const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const bcrypt = require('bcrypt');
const cors = require('cors');
const { Pool } = require('pg');
const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: 5432,
});

const multer = require('multer');
const path = require('path');

// Configure image storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// Add static files serving
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ 
  limit: '50mb',
  extended: true,
  parameterLimit: 100000
}));

app.use(
    cors({
        origin: 'http://localhost:5173',
        credentials: true,
    })
)

app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: true,
        cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 }, // 1 day
    })
);

/////////////////////////////////////////////////////////////
// Authentication APIs
// Signup, Login, IsLoggedIn and Logout

// Redirect unauthenticated users to the login page with respective status code
function isAuthenticated(req, res, next) {
    if (req.session.user) {
      next();
    } else {
      res.status(400).json({ message: "Unauthorized" });
    }
  }

function isAdmin(req, res, next) {
    if (req.session.user && req.session.user.username === 'admin') {
        next();
    } else {
        res.status(403).json({ message: "Forbidden: Admins only" });
    }
}

app.post("/search", isAuthenticated, async (req, res) => {
    const { query } = req.body;

    try {
        // Prepare the results object
        const results = {
            people: [],
            content: [],
            discussions: [],
            comments: []
        };

        // Search for people if query.people has content
        if (query.people) {
            const peopleResult = await pool.query(
                "SELECT username, profile_picture, bio FROM users WHERE username ILIKE $1",
                [`%${query.people}%`]
            );
            results.people = peopleResult.rows;
        }

        // Search for content with potential filters
        if (query.content) {
            let contentQueryText = `
                SELECT c.*, COALESCE(AVG(r.rating), 0) as average_rating
                FROM content c
                LEFT JOIN ratings r ON c.content_id = r.content_id
                WHERE c.title ILIKE $1
            `;
            const contentParams = [`%${query.content}%`];

            // Add category filter if specified
            if (query.content_filter && query.content_filter.categories &&
                query.content_filter.categories.length > 0) {
                contentQueryText += " AND c.category = $2";
                contentParams.push(query.content_filter.categories[0]);
            }

            // Add sorting if specified
            if (query.content_filter && query.content_filter.sort) {
                const sortOrder = query.content_filter.sort === 'high-to-low' ? 'DESC' : 'ASC';
                contentQueryText += ` GROUP BY c.content_id ORDER BY average_rating ${sortOrder}`;
            } else {
                contentQueryText += ` GROUP BY c.content_id`;
            }

            const contentResult = await pool.query(contentQueryText, contentParams);
            results.content = contentResult.rows;
        }

        // Search for discussions if query.discussions has content
        if (query.discussions) {
            const discussionsResult = await pool.query(
                "SELECT d.content_id, d.title, d.created_by FROM discussion_threads d WHERE d.title ILIKE $1",
                [`%${query.discussions}%`]
            );
            results.discussions = discussionsResult.rows;
        }

        res.status(200).json({
            message: "Search results",
            results
        });
    } catch (error) {
        console.error("Error searching:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});

  

app.post("/signup", async (req, res) => {
const { username, email, password } = req.body;

try {
    if(username=="admin"){
        return res.status(400).json({ message: "Error: Username cannot be admin." });
    }
    // Check if email already exists
    result = await pool.query("SELECT * FROM Users WHERE email = $1", [email]);
    if (result.rows.length > 0) {
    return res.status(400).json({ message: "Error: Email is already registered." });
    }

    result = await pool.query("SELECT * FROM Users WHERE username = $1", [username]);
    if (result.rows.length > 0) {
    return res.status(400).json({ message: "Error: Username is already taken." });
    }

    // Hash the password and insert new user
    const hashedPassword = await bcrypt.hash(password, 10);
    const userResult = await pool.query(
    "INSERT INTO Users (username, email, password_hash, isFriendListPublic) VALUES ($1, $2, $3, FALSE) RETURNING *",
    [username, email, hashedPassword]
    );

    await pool.query("INSERT INTO lists (username, list_name, is_public) VALUES ($1, 'Watchlist', FALSE)", [username]);


    // Get the user data after insertion (using RETURNING clause)
    const newUser = userResult.rows[0];

    // Send success response with the user data (without sending password)
    res.status(200).json({ message: "User Registered Successfully", user: { username: newUser.username, email: newUser.email } });

} catch (error) {
    console.error("Error signing up:", error);
    // Send generic error response in case of any other issues
    res.status(500).json({ message: "Error signing up. Please try again." });
}
});


app.post("/login", async (req, res) => {
const { email, password } = req.body;
try {
    const user = await pool.query("SELECT * FROM Users WHERE email = $1", [email]);
    if (user.rowCount > 0 ) {
        if( await bcrypt.compare(password, user.rows[0].password_hash)){
        req.session.user = { username: user.rows[0].username };
        res.status(200).json({ message: "Login successful" });
        }
        else {
            res.status(400).json({ message: "Invalid credentials" });
        }
    } else {
    res.status(400).json({ message: "User does not exist" });
    }
} catch {
    res.status(500).json({ message: "Error logging in" });
}
});

app.get("/isLoggedIn", (req, res) => {
    if (req.session.user) {
        return res.status(200).json({ loggedIn: true, username: req.session.user.username });
      } else {
        return res.status(200).json({ loggedIn: false });
      }
  });

app.get("/logout", (req, res) => {
try {
    req.session.destroy();
    res.status(200).json({ message: "Logged out successfully" });
} catch {
    res.status(500).json({ message: "Failed to log out" });
}
});

////////////////////////////////////////////////////

// this api endpoint is for displaying the friends list of a user. The request body should contain the username field which is the username of the user whose friends list is to be displayed.
app.get("/displayFriends", isAuthenticated, async (req, res) => {
    const authenticatedUser = req.session.user.username; 
    const username  = req.query.username;

    const publicCheck = await pool.query("SELECT isFriendListPublic FROM Users WHERE username = $1", [username]);
    if(publicCheck.rows.length === 0) { 
        return res.status(404).json({ message: "Error: User not found." });
    }

    if (!publicCheck.rows[0].isfriendlistpublic && authenticatedUser !== username) {
        return res.status(403).json({ message: "Error: User's friend list is private" });
      }

    try {
        const result = await pool.query("SELECT friend FROM friendships WHERE username = $1", [username]);
        res.status(200).json({ message: "Friends list displayed", friends: result.rows });
    } catch (error) {
        console.error("Error displaying friends list:", error);
        res.status(500).json({ message: "Error displaying friends list" });
    }
});

// this api endpoint is for sending a friend request. The request body should contain the receivingUser field which is the username of the user who will receive the friend request.
app.post("/sendFriendRequest", isAuthenticated, async (req, res) => {
    const { receivingUser } = req.body;
    const sendingUser = req.session.user.username;  // Assuming username is stored in session

    try {
        // Check if the receiving user exists
        const result = await pool.query("SELECT * FROM users WHERE username = $1", [receivingUser]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Error: User not found." });
        }

        // Prevent sending requests to oneself
        if (sendingUser === receivingUser) {
            return res.status(400).json({ message: "Error: You cannot send a friend request to yourself." });
        }

        // Check if a friend request already exists
        const existingRequest = await pool.query(
            "SELECT * FROM friend_requests WHERE sender_username = $1 AND receiver_username = $2",
            [sendingUser, receivingUser]
        );
        if (existingRequest.rows.length > 0) {
            return res.status(400).json({ message: "Error: Friend request already sent." });
        }

        // Insert the friend request
        const requestResult = await pool.query(
            "INSERT INTO friend_requests (sender_username, receiver_username) VALUES ($1, $2) RETURNING *",
            [sendingUser, receivingUser]
        );

        res.status(200).json({
            message: "Friend request sent successfully.",
            request: requestResult.rows[0]
        });

    } catch (error) {
        console.error("Error sending friend request:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});

// this api endpoint is for displaying the friend requests that the user has received. The response should contain the list of friend requests that the user has received.
app.get("/displayFriendRequests", isAuthenticated, async (req, res) => {
    const user = req.session.user.username;  // Assuming username is stored in session

    try {
        const receivedRequests = await pool.query("SELECT * FROM friend_requests WHERE receiver_username = $1", [user]);
        const sentRequests = await pool.query("SELECT * FROM friend_requests WHERE sender_username = $1", [user]);

        res.status(200).json({ message: "Friend requests displayed", receivedRequests: receivedRequests.rows, sentRequests: sentRequests.rows });
    } catch (error) {
        console.error("Error displaying friend requests:", error);
        res.status(500).json({ message: "Error displaying friend requests" });
    }
}
);

// this api endpoint is for accepting or rejecting a friend request. The request body should contain the sendingUser and action fields. The sendingUser field is the username of the user who sent the friend request. The action field is a string that can be either accept or reject.
app.post("/handleFriendRequest", isAuthenticated, async (req, res) => {
    const { sendingUser, action } = req.body;
    const receivingUser = req.session.user.username;  // Assuming username is stored in session

    try {
        // Get the friend request
        const request = await pool.query("SELECT * FROM friend_requests WHERE receiver_username = $1 AND sender_username = $2", [receivingUser, sendingUser]);
        if (request.rows.length === 0) {
            return res.status(404).json({ message: "Error: Friend request not found." });
        }

        // Handle the friend request
        if (action === "accept") {
            // Insert the friendship
            await pool.query(
                "INSERT INTO friendships (username, friend) VALUES ($1, $2)",
                [request.rows[0].sender_username, request.rows[0].receiver_username]
            );
            await pool.query(
                "INSERT INTO friendships (username, friend) VALUES ($1, $2)",
                [request.rows[0].receiver_username, request.rows[0].sender_username]
            );
            await pool.query(
                "DELETE FROM friend_requests WHERE receiver_username = $1 AND sender_username = $2",
                [receivingUser, sendingUser]
            );
        }

        else if (action === "reject") {
            await pool.query(
                "DELETE FROM friend_requests WHERE receiver_username = $1 AND sender_username = $2",
                [receivingUser, sendingUser]
            );
        }

        else {
            return res.status(400).json({ message: "Error: Invalid action." });
        }

        res.status(200).json({ message: "Friend request handled successfully." });

    } catch (error) {
        console.error("Error handling friend request:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
}
);

// Change the privacy of the friend list. isFriendListPublic from req.body is a boolean value that indicates whether the user is asking his friend list to be public or private.
app.post("/changeFriendListPrivacy", isAuthenticated, async (req, res) => {
    const { isFriendListPublic } = req.body;
    const username = req.session.user.username;  

    try {
        await pool.query("UPDATE users SET isFriendListPublic = $1 WHERE username = $2", [isFriendListPublic, username]);
        res.status(200).json({ message: "Friend list privacy updated successfully." });
    }
    catch (error) {
        console.error("Error updating friend list privacy:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});

app.get("/displayContent", isAuthenticated, async (req, res) => {
    const { category, sort } = req.query;
    const username = req.session.user.username;

    try {
        let query = `
            WITH avg_ratings AS (
                SELECT content_id, COALESCE(AVG(rating), 0) as average_rating 
                FROM ratings 
                GROUP BY content_id
            ),
            user_ratings AS (
                SELECT content_id, rating 
                FROM ratings 
                WHERE username = $1
            )
            SELECT 
                c.*,
                ar.average_rating,
                ur.rating as user_rating
            FROM content c
            LEFT JOIN avg_ratings ar ON c.content_id = ar.content_id
            LEFT JOIN user_ratings ur ON c.content_id = ur.content_id
        `;

        const params = [username];
        if (category) {
            query += ` WHERE c.category = $2`;
            params.push(category);
        }

        if (sort) {
            const sortOrder = sort === 'high-to-low' ? 'DESC' : 'ASC';
            query += category ? ` ORDER BY ar.average_rating ${sortOrder}` : ` ORDER BY ar.average_rating ${sortOrder}`;
        } else {
            query += ` ORDER BY c.content_id DESC`;
        }

        const contentResult = await pool.query(query, params);
        let content = contentResult.rows;
        // console.log("Database content:", content);

        try {
            // Detect platform and construct command accordingly
            const recommenderCmd = process.platform === 'win32'
                ? `recommender.exe ${username}`
                : `./recommender ${username}`;

            const { stdout, stderr } = await execPromise(recommenderCmd);
            // console.log("Recommender output:", stdout);
            if (stderr) console.error("Recommender stderr:", stderr);

            const recommendations = stdout
                .split('\n')
                .filter(line => line.startsWith('Content ID: '))
                .map(line => parseInt(line.split(': ')[1]));

            const contentMap = new Map(content.map(c => [c.content_id, c]));
            const recommendedSet = new Set(recommendations);

            const recommended = [];
            const nonRecommended = [];
            const rated = [];

            content.forEach(c => {
                if (c.user_rating != null) {
                    rated.push(c);
                } else if (recommendedSet.has(c.content_id)) {
                    recommended.push(c);
                } else {
                    nonRecommended.push(c);
                }
            });

            recommended.sort((a, b) =>
                recommendations.indexOf(a.content_id) - recommendations.indexOf(b.content_id)
            );

            nonRecommended.sort((a, b) =>
                sort ? (sort === 'high-to-low' ? b.average_rating - a.average_rating : a.average_rating - b.average_rating) :
                (b.average_rating - a.average_rating || a.title.localeCompare(b.title))
            );

            rated.sort((a, b) => b.user_rating - a.user_rating);

            content = [...recommended, ...nonRecommended, ...rated];
        } catch (error) {
            console.error('Recommendation failed:', error);
            content.sort((a, b) =>
                sort ? (sort === 'high-to-low' ? b.average_rating - a.average_rating : a.average_rating - b.average_rating) :
                (b.average_rating - a.average_rating || a.title.localeCompare(b.title))
            );
        }

        res.status(200).json({ content });
    } catch (err) {
        console.error("Error in /displayContent:", err);
        res.status(500).json({ message: "Internal server error." });
    }
});

// this api endpoint is to rate content by a user. The request body should contain the
app.post("/rateContent", isAuthenticated, async (req, res) => {
    const { content_id, rating, review_text } = req.body;
    const username = req.session.user.username;

    try {
        // Check if the content exists
        const content = await pool.query("SELECT * FROM content WHERE content_id = $1", [content_id]);
        if (content.rows.length === 0) {
            return res.status(404).json({ message: "Error: Content not found." });
        }

        // Check if the user has already rated the content
        const existingRating = await pool.query(
            "SELECT * FROM ratings WHERE username = $1 AND content_id = $2",
            [username, content_id]
        );
        if (existingRating.rows.length > 0) {
            // return res.status(400).json({ message: "Error: You have already rated this content." });
            await pool.query(
                "UPDATE ratings SET rating = $1, review_text = $2 WHERE username = $3 AND content_id = $4",
                [rating, review_text, username, content_id]
            );
            return res.status(200).json({ message: "Content rating updated successfully"
            });
        }

        // Insert the rating
        await pool.query(
            "INSERT INTO ratings (username, content_id, rating, review_text) VALUES ($1, $2, $3, $4)",
            [username, content_id, rating, review_text]
        );

        res.status(200).json({ message: "Content rated successfully." });

    } catch (error) {
        console.error("Error rating content:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});


// check this once. Not Done yet
app.post("/createList", isAuthenticated, async (req, res) => {
    let { list_name, is_public } = req.body;
    const username = req.session.user.username;

    if(!is_public) {
        is_public = false;
    }

    try {
        const result = await pool.query("SELECT * FROM lists WHERE username = $1 AND list_name = $2", [username, list_name]);
        if (result.rows.length > 0) {
            return res.status(400).json({ message: "Error: List already exists." });
        }

        await pool.query("INSERT INTO lists (username, list_name, is_public) VALUES ($1, $2, $3)", [username, list_name, is_public]);
        res.status(200).json({ message: "List created successfully." });
    } catch (error) {
        console.error("Error creating list:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});

app.post("/addToList", isAuthenticated, async (req, res) => {
    const { list_name, content_id } = req.body;
    const username = req.session.user.username;

    try {
        // Check if the content exists
        const content = await pool.query("SELECT * FROM content WHERE content_id = $1", [content_id]);
        if (content.rows.length === 0) {
            return res.status(404).json({ message: "Error: Content not found." });
        }

       

        // Check if the list exists
        const list = await pool.query("SELECT * FROM lists WHERE username = $1 AND list_name = $2", [username, list_name]);
        if (list.rows.length === 0) {
            return res.status(404).json({ message: "Error: List not found." });
        }

       

        // Check if the content is already in the list
        const existingContent = await pool.query(
            "SELECT * FROM list_items WHERE list_name = $1 AND content_id = $2",
            [list_name, content_id]
        );
        if (existingContent.rows.length > 0) {
            return res.status(200).json({ message: "Content already in the list." });
        }

   

        // Insert the content into the list
        await pool.query(
            "INSERT INTO list_items (list_name, content_id, username) VALUES ($1, $2, $3)",
            [list_name, content_id, username]
        );

        res.status(200).json({ message: "Content added to list successfully." });

    } catch (error) {
        console.error("Error adding content to list:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});

app.get("/displayList", isAuthenticated, async (req, res) => {
    const { list_owner, list_name } = req.query;
    const username = req.session.user.username;

    try {
        // Check if the list exists
        const list = await pool.query(
            "SELECT * FROM lists WHERE username = $1 AND list_name = $2", 
            [list_owner, list_name]
        );
        
        if (list.rows.length === 0) {
            return res.status(404).json({ message: "Error: List not found." });
        }

        // Check list visibility
        if (!list.rows[0].is_public && list_owner !== username) {
            return res.status(403).json({ message: "Error: List not found." });
        }

        // Get content details with JOIN
        const content = await pool.query(
            `SELECT c.content_id, c.title, c.description, c.category, c.genre 
             FROM list_items li
             JOIN content c ON li.content_id = c.content_id
             WHERE li.list_name = $1 AND li.username = $2`,
            [list_name, list_owner]
        );

        res.status(200).json({ 
            message: "List displayed", 
            content: content.rows 
        });

    } catch (error) {
        console.error("Error displaying list:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
// Modified create discussion thread endpoint
// Updated create discussion thread endpoint
app.post("/createDiscussionThread", isAuthenticated, async (req, res) => {
    const { content_id, title, body } = req.body;
    const created_by = req.session.user.username;

    try {
        // Check for existing thread with same title for this content
        const existing = await pool.query(
            "SELECT thread_id FROM discussion_threads WHERE content_id = $1 AND title = $2",
            [content_id, title]
        );
        
        if (existing.rows.length > 0) {
            return res.status(409).json({ 
                message: "Thread with this title already exists",
                thread_id: existing.rows[0].thread_id
            });
        }

        // Insert new thread
        const result = await pool.query(
            "INSERT INTO discussion_threads (content_id, title, body, created_by) " +
            "VALUES ($1, $2, $3, $4) RETURNING thread_id",
            [content_id, title, body, created_by]
        );
        
        res.status(201).json({ 
            message: "Thread created successfully",
            thread_id: result.rows[0].thread_id
        });
    } catch (error) {
        console.error("Error creating thread:", error);
        res.status(500).json({ message: "Error creating discussion thread" });
    }
});

// Get thread by ID
app.get("/thread/:threadId", async (req, res) => {
    const { threadId } = req.params;
    try {
        const result = await pool.query(`
            SELECT 
                d.*,
                c.title as content_title
            FROM discussion_threads d
            JOIN content c ON d.content_id = c.content_id
            WHERE d.thread_id = $1
        `, [threadId]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Thread not found" });
        }
        
        res.status(200).json({ thread: result.rows[0] });
    } catch (error) {
        console.error("Error fetching thread:", error);
        res.status(500).json({ message: "Error fetching thread" });
    }
});

// Get comments by thread ID
app.get("/thread/:threadId/comments", async (req, res) => {
    try {
        const result = await pool.query(`
            WITH RECURSIVE comment_tree AS (
                SELECT 
                    reply_id,
                    body,
                    created_by,
                    created_at,
                    parent_reply_id,
                    ARRAY[reply_id] AS path,
                    0 AS depth
                FROM thread_replies
                WHERE parent_reply_id IS NULL
                    AND thread_id = $1
                
                UNION ALL
                
                SELECT 
                    r.reply_id,
                    r.body,
                    r.created_by,
                    r.created_at,
                    r.parent_reply_id,
                    ct.path || r.reply_id,
                    ct.depth + 1
                FROM thread_replies r
                JOIN comment_tree ct ON r.parent_reply_id = ct.reply_id
            )
            SELECT * FROM comment_tree
            ORDER BY path;
        `, [req.params.threadId]);

        res.status(200).json({ comments: result.rows });
    } catch (error) {
        console.error("Error fetching comments:", error);
        res.status(500).json({ message: "Error fetching comments" });
    }
});

app.get("/displayThreads", isAuthenticated, async (req, res) => {
        const { content_id } = req.query;  // Access query parameters from req.query
        const username = req.session.user.username;
        try {
            // Check if the content exists
            const content = await pool.query("SELECT * FROM content WHERE content_id = 1");
            if (content.rows.length === 0) {
                return res.status(404).json({ message: "Error: Content not found." });
            }
            
            
            // Get the discussion threads
            const threads = await pool.query("SELECT * FROM discussion_threads WHERE content_id = $1", [content_id]);
           
            res.status(200).json({ message: "Discussion threads displayed", threads: threads.rows });

        }
        catch (error) {
            console.error("Error displaying discussion threads:", error);
            res.status(500).json({ message: "Internal server error. Please try again later." });
        }
    });

app.get("/displayComments", isAuthenticated, async (req, res) => {
    const { content_id, thread_title } = req.query;  // Access query parameters from req.query

    if (!content_id || !thread_title) {
        return res.status(400).json({ message: "Error: Missing content_id or thread_title." });
    }

    try {
        // Check if the content exists
        const content = await pool.query("SELECT * FROM content WHERE content_id = $1", [content_id]);
        if (content.rows.length === 0) {
            return res.status(404).json({ message: "Error: Content not found." });
        }

        // Check if the thread exists
        const thread = await pool.query("SELECT * FROM discussion_threads WHERE content_id = $1 AND title = $2", [content_id, thread_title]);
        if (thread.rows.length === 0) {
            return res.status(404).json({ message: "Error: Discussion thread not found." });
        }

        // Get the comments
        const comments = await pool.query("SELECT * FROM comments WHERE content_id = $1 AND thread_title = $2", [content_id, thread_title]);
        res.status(200).json({ message: "Comments displayed", comments: comments.rows });

    } catch (error) {
        console.error("Error displaying comments:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});

app.get("/getRatings", isAuthenticated, async (req, res) => {
    const { content_id } = req.query;
    
    try {
      const result = await pool.query(
        "SELECT username, rating, review_text FROM ratings WHERE content_id = $1",
        [content_id]
      );
      
      res.status(200).json({ ratings: result.rows });
    } catch (error) {
      console.error("Error fetching ratings:", error);
      res.status(500).json({ message: "Error fetching ratings" });
    }
  });

  app.get("/getUserLists", isAuthenticated, async (req, res) => {
    const username = req.session.user.username;
  
    try {
      const result = await pool.query(
        "SELECT list_name, is_public FROM lists WHERE username = $1",
        [username]
      );
      
      res.status(200).json({ lists: result.rows });
    } catch (error) {
      console.error("Error fetching lists:", error);
      res.status(500).json({ message: "Error fetching lists" });
    }
  });


  // Get user profile endpoint
app.get("/getUserProfile", isAuthenticated, async (req, res) => {
    const { username } = req.query;
    
    try {
      const result = await pool.query(
        "SELECT username, email, bio, profile_picture, isFriendListPublic FROM users WHERE username = $1",
        [username]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.status(200).json(result.rows[0]);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Error fetching profile" });
    }
  });

app.post("/editBio", isAuthenticated, async (req, res) => {
    const { bio } = req.body;
    const username = req.session.user.username;

    try {
        await pool.query("UPDATE users SET bio = $1 WHERE username = $2", [bio, username]);
        res.status(200).json({ message: "Bio updated successfully." });
    } catch (error) {
        console.error("Error updating bio:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});

app.post("/unfriend", isAuthenticated, async (req, res) => {
    const { friend } = req.body;
    const username = req.session.user.username;

    // console.log("Reached 1: " + username + " " + friend);

    try {
        // Check if the friendship exists
        const friendship = await pool.query(
            "SELECT * FROM friendships WHERE username = $1 AND friend = $2",
            [username, friend]
        );
        if (friendship.rows.length === 0) {
            return res.status(404).json({ message: "Error: Friendship not found." });
        }

        // console.log("Reached 2: " + friendship.rows.length);

        // Delete the friendship
        await pool.query(
            "DELETE FROM friendships WHERE username = $1 AND friend = $2",
            [username, friend]
        );
        await pool.query(
            "DELETE FROM friendships WHERE friend = $1 AND username = $2",
            [username, friend]
        );

        // console.log("Reached 3: Deletion Done");

        res.status(200).json({ message: "Unfriended successfully." });

    } catch (error) {
        console.error("Error unfriending:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});


// Get conversations
app.get("/conversations", isAuthenticated, async (req, res) => {
    const username = req.session.user.username;
    
    try {
        const result = await pool.query(`
            SELECT 
                u.username,
                u.profile_picture,
                m.message_text as last_message,
                m.created_at as last_message_at,
                COUNT(CASE WHEN m.is_read = false AND m.receiver_username = $1 THEN 1 END) as unread_count
            FROM (
                SELECT 
                    CASE WHEN sender_username = $1 THEN receiver_username ELSE sender_username END as partner,
                    MAX(message_id) as last_message_id
                FROM messages
                WHERE sender_username = $1 OR receiver_username = $1
                GROUP BY partner
            ) AS latest
            JOIN messages m ON latest.last_message_id = m.message_id
            JOIN users u ON latest.partner = u.username
            GROUP BY u.username, u.profile_picture, m.message_text, m.created_at
            ORDER BY m.created_at DESC
        `, [username]);

        res.status(200).json({ conversations: result.rows });
    } catch (error) {
        console.error("Error fetching conversations:", error);
        res.status(500).json({ message: "Error fetching conversations" });
    }
});

// Get messages with a user
app.get("/messages/:username", isAuthenticated, async (req, res) => {
    const currentUser = req.session.user.username;
    const otherUser = req.params.username;

    try {
        const messages = await pool.query(`
            SELECT m.*, u.profile_picture as sender_profile
            FROM messages m
            JOIN users u ON m.sender_username = u.username
            WHERE (sender_username = $1 AND receiver_username = $2)
            OR (sender_username = $2 AND receiver_username = $1)
            ORDER BY created_at ASC
        `, [currentUser, otherUser]);

        res.status(200).json({ messages: messages.rows });
    } catch (error) {
        console.error("Error fetching messages:", error);
        res.status(500).json({ message: "Error fetching messages" });
    }
});

// Send message
app.post("/messages", isAuthenticated, async (req, res) => {
    const { receiver_username, message_text } = req.body;
    const sender_username = req.session.user.username;

    try {
        const result = await pool.query(
            "INSERT INTO messages (sender_username, receiver_username, message_text) VALUES ($1, $2, $3) RETURNING *",
            [sender_username, receiver_username, message_text]
        );
        
        res.status(201).json({ message: result.rows[0] });
    } catch (error) {
        console.error("Error sending message:", error);
        res.status(500).json({ message: "Error sending message" });
    }
});

// Mark messages as read
app.put("/messages/mark-read", isAuthenticated, async (req, res) => {
    const currentUser = req.session.user.username;
    const { sender_username } = req.body;

    try {
        await pool.query(
            "UPDATE messages SET is_read = true WHERE sender_username = $1 AND receiver_username = $2",
            [sender_username, currentUser]
        );
        
        res.status(200).json({ success: true });
    } catch (error) {
        console.error("Error marking messages as read:", error);
        res.status(500).json({ message: "Error marking messages as read" });
    }
});

app.get("/thread/:threadId", async (req, res) => {
    const { threadId } = req.params;
    try {
      const result = await pool.query(
        "SELECT * FROM discussion_threads WHERE thread_id = $1",
        [threadId]
      );
      res.status(200).json({ thread: result.rows[0] });
    } catch (error) {
      res.status(500).json({ message: "Error fetching thread" });
    }
  });
// Get nested comments by thread_id
app.get("/thread/:threadId/comments", async (req, res) => {
    try {
      const result = await pool.query(`
        WITH RECURSIVE comment_tree AS (
          SELECT 
            reply_id,
            body,
            created_by,
            created_at,
            parent_reply_id,
            ARRAY[reply_id] AS path,
            0 AS depth
          FROM thread_replies
          WHERE parent_reply_id IS NULL
            AND thread_id = $1  // Only 1 parameter needed
          
          UNION ALL
          
          SELECT 
            r.reply_id,
            r.body,
            r.created_by,
            r.created_at,
            r.parent_reply_id,
            ct.path || r.reply_id,
            ct.depth + 1
          FROM thread_replies r
          JOIN comment_tree ct ON r.parent_reply_id = ct.reply_id
        )
        SELECT * FROM comment_tree
        ORDER BY path;
      `, [req.params.threadId]);  // Pass only threadId
  
      res.status(200).json({ comments: result.rows });
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Error fetching comments" });
    }
  });
  
  app.post("/comments", isAuthenticated, async (req, res) => {
    const { thread_id, body, parent_reply_id } = req.body;
    const username = req.session.user.username;

    console.log(thread_id);
    console.log(body);
    console.log(parent_reply_id);
    console.log(username);
  
    try {
      const result = await pool.query(
        "INSERT INTO thread_replies (thread_id, parent_reply_id, body, created_by) VALUES ($1, $2, $3, $4) RETURNING *",
        [thread_id, parent_reply_id || null, body, username]
      );
      
      res.status(200).json(result.rows[0]);
    } catch (error) {
      res.status(500).json({ message: "Error creating comment" });
    }
  });

  // Get friends of friends but not direct friends or self
  app.get("/friendsOfFriends", isAuthenticated, async (req, res) => {
    const username = req.session.user.username;

    try {
        // Get direct friends
        const directFriendsRes = await pool.query(
            "SELECT friend FROM friendships WHERE username = $1",
            [username]
        );
        const directFriends = directFriendsRes.rows.map(r => r.friend);

        // Get friends of friends (second degree)
        const friendsOfFriendsRes = await pool.query(
            `
            SELECT DISTINCT u.username, u.bio, u.profile_picture
            FROM friendships f1
            JOIN friendships f2 ON f1.friend = f2.username
            JOIN users u ON u.username = f2.friend
            WHERE f1.username = $1
              AND u.username <> $1
              AND u.username NOT IN (
                (SELECT friend FROM friendships WHERE username = $1)
              )
            `,
            [username]
        );

        if (friendsOfFriendsRes.rows.length === 0) {
            const randomUsersRes = await pool.query(
              `SELECT username, bio, profile_picture 
               FROM users 
               WHERE username <> $1 
               AND username NOT IN (
                 SELECT friend FROM friendships WHERE username = $1
               ) 
               ORDER BY RANDOM() 
               LIMIT 5`,
              [username] // Pass username once (used in both conditions)
            );
            return res.status(200).json({ users: randomUsersRes.rows });
          }
          

        res.status(200).json({ users: friendsOfFriendsRes.rows });
    } catch (error) {
        console.error("Error fetching friends of friends:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});


// Admin-only endpoint to add content
app.post("/admin/addContent", isAuthenticated, isAdmin, async (req, res) => {
    const { title, description, category, genre } = req.body;
    if (!title || !description || !category || !genre) {
        return res.status(400).json({ message: "All fields are required." });
    }    
    try {
        const result = await pool.query(
            "INSERT INTO content (title, description, category, genre) VALUES ($1, $2, $3, $4) RETURNING *",
            [title, description, category, genre]
        );
        res.status(201).json({ message: "Content added successfully.", content: result.rows[0] });
    } catch (error) {
        console.error("Error adding content:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});

app.delete("/admin/deleteContent/:content_id", isAuthenticated, isAdmin, async (req, res) => {
    const { content_id } = req.params;
    try {
        // Optionally, check if content exists first
        const check = await pool.query("SELECT * FROM content WHERE content_id = $1", [content_id]);
        if (check.rows.length === 0) {
            return res.status(404).json({ message: "Content not found." });
        }
        await pool.query("DELETE FROM content WHERE content_id = $1", [content_id]);
        res.status(200).json({ message: "Content deleted successfully." });
    } catch (error) {
        console.error("Error deleting content:", error);
        res.status(500).json({ message: "Internal server error. Please try again later." });
    }
});


// Add profile picture upload endpoint
// Upload or update profile picture
app.post("/uploadProfilePicture", isAuthenticated, async (req, res) => {
    const { imageData } = req.body;
    const username = req.session.user.username;
  
    try {
      await pool.query(
        "UPDATE users SET profile_picture = $1 WHERE username = $2",
        [imageData, username]
      );
      res.status(200).json({ message: "Profile picture updated successfully" });
    } catch (error) {
      console.error("Error updating profile picture:", error);
      res.status(500).json({ message: "Failed to update profile picture" });
    }
  });
  
  // Update existing getUserProfile endpoint
// Get user profile (ensure profile_picture is always present)
app.get("/getUserProfile", isAuthenticated, async (req, res) => {
    const { username } = req.query;
    try {
      const result = await pool.query(
        "SELECT username, email, bio, profile_picture, isFriendListPublic FROM users WHERE username = $1",
        [username]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }
      // Always include profile_picture (empty string if not set)
      res.status(200).json({
        ...result.rows[0],
        profile_picture: result.rows[0].profile_picture || ""
      });
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Error fetching profile" });
    }
  });

  // Get all threads, sorted by interaction_count (number of replies) and last_activity
app.get("/threads", async (req, res) => {
    try {
      // Get threads with interaction count (number of replies) and last activity (most recent reply or thread creation)
      const result = await pool.query(`
        SELECT 
          dt.thread_id,
          dt.title,
          dt.body,
          dt.created_by,
          dt.created_at,
          COUNT(tr.reply_id) AS interaction_count,
          GREATEST(
            COALESCE(MAX(tr.created_at), dt.created_at), 
            dt.created_at
          ) AS last_activity
        FROM discussion_threads dt
        LEFT JOIN thread_replies tr ON dt.thread_id = tr.thread_id
        GROUP BY dt.thread_id
        ORDER BY interaction_count DESC, last_activity DESC, dt.created_at DESC
        LIMIT 30
      `);
  
      res.status(200).json({ threads: result.rows });
    } catch (error) {
      console.error("Error fetching threads:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });
  


app.listen(PORT, () => console.log(`Server running on port ${PORT}`));