import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Navbar from "../components/layout/Navbar";

interface Comment {
  reply_id: number;
  body: string;
  created_by: string;
  created_at: string;
  depth: number;
  path: number[];
  parent_reply_id?: number;
}

interface ThreadDetails {
  title: string;
  body: string;
  content_id: number;
  thread_id: number;
  content_title: string;
  created_by: string;
  created_at: string;
}

const ThreadPage = () => {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const [comments, setComments] = useState<Comment[]>([]);
  const [threadDetails, setThreadDetails] = useState<ThreadDetails | null>(null);
  const [parentCommentId, setParentCommentId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const topLevelTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const replyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch(`http://localhost:3000/isLoggedIn`, {
          credentials: "include",
        });
        const data = await res.json();
        if (data.loggedIn === false) {
          navigate("/login");
        }
      } catch (error) {
        console.error("Error checking login status:", error);
      }
    };
    checkStatus();
  }, [navigate]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const threadRes = await fetch(
          `http://localhost:3000/thread/${threadId}`,
          { credentials: "include" }
        );
        if (!threadRes.ok) throw new Error("Thread not found");
        const threadData = await threadRes.json();
        if (!threadData.thread) throw new Error("Thread not found");
        setThreadDetails(threadData.thread);

        const commentsRes = await fetch(
          `http://localhost:3000/thread/${threadId}/comments`,
          { credentials: "include" }
        );
        const commentsData = await commentsRes.json();
        setComments(commentsData.comments);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
        navigate("/404", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [threadId, navigate]);

  const handleAddComment = async (
    e: React.FormEvent,
    parentReplyId: number | null = null
  ) => {
    e.preventDefault();
    let text = "";
    if (parentReplyId === null) {
      text = topLevelTextareaRef.current?.value.trim() || "";
    } else {
      text = replyTextareaRef.current?.value.trim() || "";
    }
    if (!text || !threadDetails) return;

    try {
      const response = await fetch("http://localhost:3000/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          thread_id: threadDetails.thread_id,
          body: text,
          parent_reply_id: parentReplyId,
        }),
        credentials: "include",
      });

      if (!response.ok) throw new Error("Failed to add comment");

      const newCommentsRes = await fetch(
        `http://localhost:3000/thread/${threadId}/comments`,
        { credentials: "include" }
      );
      const newData = await newCommentsRes.json();
      setComments(newData.comments);

      if (parentReplyId === null && topLevelTextareaRef.current) {
        topLevelTextareaRef.current.value = "";
      } else if (replyTextareaRef.current) {
        replyTextareaRef.current.value = "";
      }
      setParentCommentId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Comment submission failed"
      );
    }
  };

  const CommentNode = ({
    comment,
    depth = 0,
  }: {
    comment: Comment;
    depth?: number;
  }) => (
    <div style={{ marginLeft: `${depth * 2}rem` }} className="mt-2">
      <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <div>
            <span className="font-semibold text-mal-blue">
              {comment.created_by}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-300 ml-2">
              {new Date(comment.created_at).toLocaleDateString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <button
            onClick={() => setParentCommentId(comment.reply_id)}
            className="text-sm text-mal-blue hover:underline"
          >
            Reply
          </button>
        </div>
        <p className="text-gray-700 dark:text-gray-200">{comment.body}</p>

        {parentCommentId === comment.reply_id && (
          <form onSubmit={(e) => handleAddComment(e, comment.reply_id)} className="mt-4">
            <textarea
              ref={replyTextareaRef}
              className="w-full p-4 border rounded-lg mb-2 dark:bg-gray-600 dark:text-white dark:border-gray-500"
              placeholder={`Replying to ${comment.created_by}...`}
              rows={3}
              required
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-mal-blue text-white px-4 py-2 rounded hover:bg-mal-blue-dark"
              >
                Post Reply
              </button>
              <button
                type="button"
                onClick={() => setParentCommentId(null)}
                className="text-red-500 px-4 py-2"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {comments
        .filter((c) => c.parent_reply_id === comment.reply_id)
        .map((child) => (
          <CommentNode key={child.reply_id} comment={child} depth={depth + 1} />
        ))}
    </div>
  );

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800">
      <Navbar />
      <main className="container mx-auto p-4">
        {threadDetails && (
          <Link
            to={`/content/${threadDetails.content_id}`}
            className="text-mal-blue hover:underline mb-4 block"
          >
            &larr; Back to {threadDetails.content_title}
          </Link>
        )}

        {threadDetails && (
          <div className="bg-white dark:bg-gray-700 rounded-lg shadow-sm p-6 mb-6">
            <h1 className="text-3xl font-bold mb-4 dark:text-gray-200">{threadDetails.title}</h1>
            <div className="prose mb-8">
              <p className="text-gray-600 dark:text-gray-300">{threadDetails.body}</p>
            </div>

            <div className="border-t pt-6 dark:border-gray-600">
              <h2 className="text-2xl font-bold mb-6 dark:text-gray-200">Discussion</h2>

              {parentCommentId === null && (
                <form onSubmit={(e) => handleAddComment(e, null)} className="mb-8">
                  <textarea
                    ref={topLevelTextareaRef}
                    className="w-full p-4 border rounded-lg mb-4 dark:bg-gray-600 dark:text-white dark:border-gray-500"
                    placeholder="Write your comment..."
                    rows={4}
                    required
                  />
                  <button
                    type="submit"
                    className="bg-mal-blue text-white px-6 py-2 rounded-lg hover:bg-mal-blue-dark transition-colors"
                  >
                    Post Comment
                  </button>
                </form>
              )}

              <div className="space-y-4">
                {comments
                  .filter((c) => !c.parent_reply_id)
                  .map((comment) => (
                    <CommentNode key={comment.reply_id} comment={comment} />
                  ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ThreadPage;