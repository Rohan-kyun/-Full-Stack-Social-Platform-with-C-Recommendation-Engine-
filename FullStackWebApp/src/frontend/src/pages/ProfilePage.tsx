import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Zoom from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';

const apiUrl = import.meta.env.VITE_API_URL;

interface UserProfile {
  username: string;
  email: string;
  bio: string;
  profile_picture: string;
  isfriendlistpublic: boolean;
}

interface List {
  list_name: string;
  is_public: boolean;
}

interface Content {
  content_id: number;
  title: string;
  category?: string;
  genre?: string;
  description?: string;
}

const ProfilePage = () => {
  const { username: profileUsername } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [lists, setLists] = useState<List[]>([]);
  const [listContents, setListContents] = useState<Record<string, Content[]>>({});
  const [friends, setFriends] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [incomingRequests, setIncomingRequests] = useState<string[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<string[]>([]);
  const [selectedList, setSelectedList] = useState<string>('');
  const [selectedContentId, setSelectedContentId] = useState<number | ''>('');
  const [newListName, setNewListName] = useState<string>('');
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [contents, setContents] = useState<Content[]>([]);
  const [friendshipStatus, setFriendshipStatus] = useState<string>('none');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editedBio, setEditedBio] = useState<string>('');
  const [currentUsername, setCurrentUsername] = useState<string>('');
  const [refreshFriendData, setRefreshFriendData] = useState<number>(0);
  const [previewImage, setPreviewImage] = useState('');
  const [isEditingImage, setIsEditingImage] = useState(false);

  const fetchFriendRequestData = async () => {
    try {
      const friendRequestsRes = await fetch(`${apiUrl}/displayFriendRequests`, { credentials: 'include' });
      const friendRequestsData = await friendRequestsRes.json();

      setIncomingRequests(friendRequestsData.receivedRequests?.map((req: any) => req.sender_username) || []);
      setOutgoingRequests(friendRequestsData.sentRequests?.map((req: any) => req.receiver_username) || []);

      const incomingRequest = friendRequestsData.receivedRequests.find(
        (req: any) => req.sender_username === profileUsername
      );
      const outgoingRequest = friendRequestsData.sentRequests.find(
        (req: any) => req.receiver_username === profileUsername
      );

      if (incomingRequest) {
        setFriendshipStatus('incoming');
      } else if (outgoingRequest) {
        setFriendshipStatus('pending');
      } else {
        const friendshipsRes = await fetch(`${apiUrl}/displayFriends?username=${currentUsername}`, {
          credentials: 'include',
        });
        const friendshipsData = await friendshipsRes.json();
        const isFriend = friendshipsData.friends.some((friend: any) => friend.friend === profileUsername);

        if (isFriend) {
          setFriendshipStatus('friends');
        } else {
          setFriendshipStatus('none');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load friend requests');
    }
  };

  const fetchFriendsData = async () => {
    try {
      if (currentUsername === profileUsername || (profile && profile.isfriendlistpublic)) {
        const friendsRes = await fetch(`${apiUrl}/displayFriends?username=${profileUsername}`, { credentials: 'include' });
        const friendsData = await friendsRes.json();
        setFriends(friendsData.friends?.map((f: any) => f.friend) || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load friends');
    }
  };

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const currentUserRes = await fetch(`${apiUrl}/isLoggedIn`, { credentials: 'include' });
        const currentUserData = await currentUserRes.json();
        setCurrentUsername(currentUserData.username);
        setIsOwnProfile(currentUserData.username === profileUsername);

        const profileRes = await fetch(`${apiUrl}/getUserProfile?username=${profileUsername}`, { credentials: 'include' });
        const profileData = await profileRes.json();
        setProfile(profileData);

        const listsRes = await fetch(`${apiUrl}/getUserLists?username=${profileUsername}`, { credentials: 'include' });
        const listsData = await listsRes.json();
        setLists(listsData.lists || []);

        const contentsPromises = listsData.lists.map(async (list: List) => {
          const res = await fetch(
            `${apiUrl}/displayList?list_owner=${profileUsername}&list_name=${list.list_name}`,
            { credentials: 'include' }
          );
          return res.json();
        });

        const contentsRes = await fetch(`${apiUrl}/displayContent`, {
          credentials: 'include'
        });
        const contentsData = await contentsRes.json();
        setContents(contentsData.content || []);

        const contentsResults = await Promise.all(contentsPromises);
        const newListContents = listsData.lists.reduce((acc: Record<string, Content[]>, list: List, index: number) => {
          acc[list.list_name] = contentsResults[index].content || [];
          return acc;
        }, {});
        setListContents(newListContents);

      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [profileUsername]);

  useEffect(() => {
    if (currentUsername) {
      fetchFriendRequestData();
      fetchFriendsData();
    }
  }, [currentUsername, profileUsername, refreshFriendData, profile]);

  const handleUnfriendRequest = async () => {
    try {
      const response = await fetch(`${apiUrl}/unfriend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friend: profileUsername }),
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to unfriend');
      setRefreshFriendData(prev => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unfriend');
    }
  };

  const handleEdit = () => {
    setEditedBio(profile?.bio || '');
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedBio(profile?.bio || '');
  };

  const handleSave = async () => {
    try {
      const response = await fetch(`${apiUrl}/editBio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio: editedBio }),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to update bio');

      setProfile(prevProfile =>
        prevProfile ? { ...prevProfile, bio: editedBio } : null
      );

      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update bio');
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`${apiUrl}/createList`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          list_name: newListName,
          is_public: !isPrivate,
        }),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to create list');

      const newList = await response.json();
      setLists([...lists, newList]);
      setNewListName('');
      setIsPrivate(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'List creation failed');
    }
  };

  const handleFriendRequest = async (sendingUser: string, action: string) => {
    try {
      const response = await fetch(`${apiUrl}/handleFriendRequest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sendingUser,
          action
        }),
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Failed to ${action} friend request`);
      }

      setRefreshFriendData(prev => prev + 1);
      alert(`Friend request ${action}ed successfully!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action} friend request`);
    }
  };

  const handleSendRequest = async () => {
    try {
      const response = await fetch(`${apiUrl}/sendFriendRequest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receivingUser: profileUsername }),
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Failed to send friend request');
      alert('Friend request sent successfully!');
      setRefreshFriendData(prev => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send friend request');
    }
  };

  const handleAcceptRequest = async () => {
    await handleFriendRequest(profileUsername as string, 'accept');
  };

  const handleRejectRequest = async () => {
    await handleFriendRequest(profileUsername as string, 'reject');
  };

  const handleAddToList = async () => {
    if (!selectedList || !selectedContentId) return;

    try {
      const response = await fetch(`${apiUrl}/addToList`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          list_name: selectedList,
          content_id: selectedContentId
        }),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to add to list');

      const res = await fetch(
        `${apiUrl}/displayList?list_owner=${profileUsername}&list_name=${selectedList}`,
        { credentials: 'include' }
      );

      const listData = await res.json();
      setListContents({
        ...listContents,
        [selectedList]: listData.content || []
      });

      alert('Added to list successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'List addition failed');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        try {
          const res = await fetch(`${apiUrl}/uploadProfilePicture`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ imageData: base64String })
          });
          console.log(base64String);
          if (res.ok) {
            setProfile(prev => prev ? { ...prev, profile_picture: base64String } : null);
          }
        } catch (error) {
          setError(error instanceof Error ? error.message : 'Upload failed');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800">
      <Navbar />
      <main className="container mx-auto p-4">
        {profile && (
          <div className="bg-white dark:bg-gray-700 rounded-lg shadow-sm p-6 mb-6">
            <div className="flex items-center gap-6 mb-8">
              <div className="relative group">
                <Zoom>
                  <img 
                    src={profile.profile_picture || '/default.jpg'} 
                    alt="Profile"
                    className="w-32 h-32 rounded-full cursor-pointer object-cover border-4 border-white shadow-lg dark:border-gray-600"
                  />
                </Zoom>
                {isOwnProfile && (
                  <>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      id="profileUpload"
                      onChange={handleImageUpload}
                    />
                    <label 
                      htmlFor="profileUpload"
                      className="absolute bottom-0 right-0 bg-white dark:bg-gray-700 rounded-full p-2 shadow-md cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-all"
                    >
                      <svg className="w-6 h-6 text-gray-700 dark:text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </label>
                  </>
                )}
              </div>
              <div>
                <h1 className="text-3xl font-bold dark:text-gray-200">{profile.username}</h1>
                {isEditing ? (
                  <div className="mt-2">
                    <textarea
                      className="w-full p-2 border rounded-md dark:bg-gray-600 dark:text-white dark:border-gray-500"
                      value={editedBio}
                      onChange={(e) => setEditedBio(e.target.value)}
                      rows={3}
                    ></textarea>
                    <div className="mt-2 space-x-2">
                      <button 
                        className="px-4 py-1 bg-blue-500 text-white rounded-md"
                        onClick={handleSave}
                      >
                        Save
                      </button>
                      <button 
                        className="px-4 py-1 bg-gray-300 dark:bg-gray-600 rounded-md dark:text-gray-200"
                        onClick={handleCancel}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center">
                    <p className="text-gray-600 dark:text-gray-300">{profile.bio}</p>
                    {isOwnProfile && (
                      <button 
                        className="ml-2 text-blue-500 hover:text-blue-700"
                        onClick={handleEdit}
                      >
                        <span className="text-sm">Edit Bio</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {!isOwnProfile && (
              <div className="flex gap-4 mb-8">
                {friendshipStatus === 'none' && (
                  <button
                    onClick={handleSendRequest}
                    className="bg-mal-blue text-white px-4 py-2 rounded hover:bg-mal-blue-dark"
                  >
                    Send Friend Request
                  </button>
                )}
                {friendshipStatus === 'pending' && (
                  <button className="bg-gray-400 text-white px-4 py-2 rounded cursor-not-allowed">
                    Pending Request
                  </button>
                )}
                {friendshipStatus === 'incoming' && (
                  <>
                    <button
                      onClick={handleAcceptRequest}
                      className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                    >
                      Accept Request
                    </button>
                    <button
                      onClick={handleRejectRequest}
                      className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
                    >
                      Reject Request
                    </button>
                  </>
                )}
                {friendshipStatus === 'friends' && (
                  <button className="bg-gray-400 text-white px-4 py-2 rounded cursor-not-allowed">
                    Already Friends
                  </button>
                )}
                {friendshipStatus === 'friends' && (
                  <button
                    onClick={handleUnfriendRequest}
                    className="bg-red-800 text-white px-4 py-2 rounded hover:bg-red-900"
                  >
                    Unfriend
                  </button>
                )}
                <Link
                  to={`/messages/${profileUsername}`}
                  className="bg-mal-blue text-white px-4 py-2 rounded hover:bg-mal-blue-dark"
                >
                  Message
                </Link>
              </div>
            )}

            {(isOwnProfile || (profile && profile.isfriendlistpublic)) && (
              <section className="mb-8">
                <h2 className="text-2xl font-bold mb-4 text-mal-blue dark:text-gray-200">
                  Friends ({friends.length})
                </h2>
                {friends.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {friends.map((friend) => (
                      <div
                        key={friend}
                        className="bg-gray-50 dark:bg-gray-700 p-4 rounded hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                      >
                        <Link
                          to={`/profile/${friend}`}
                          className="text-mal-blue hover:underline"
                        >
                          {friend}
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-gray-300">No friends to display</p>
                )}
              </section>
            )}

            {isOwnProfile && (
              <>
                <section className="mb-8">
                  <h2 className="text-2xl font-bold mb-4 text-mal-blue dark:text-gray-200">
                    Incoming Friend Requests ({incomingRequests.length})
                  </h2>
                  {incomingRequests.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {incomingRequests.map((request) => (
                        <div
                          key={request}
                          className="bg-gray-50 dark:bg-gray-700 p-4 rounded hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                        >
                          <Link
                            to={`/profile/${request}`}
                            className="text-mal-blue hover:underline block mb-2"
                          >
                            {request}
                          </Link>
                          <div className="flex gap-2 mt-2">
                            <button
                              onClick={() => handleFriendRequest(request, "accept")}
                              className="bg-green-500 text-white px-2 py-1 rounded text-sm hover:bg-green-600"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => handleFriendRequest(request, "reject")}
                              className="bg-red-500 text-white px-2 py-1 rounded text-sm hover:bg-red-600"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 dark:text-gray-300">No incoming friend requests</p>
                  )}
                </section>

                <section className="mb-8">
                  <h2 className="text-2xl font-bold mb-4 text-mal-blue dark:text-gray-200">
                    Sent Friend Requests ({outgoingRequests.length})
                  </h2>
                  {outgoingRequests.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {outgoingRequests.map((request) => (
                        <div
                          key={request}
                          className="bg-gray-50 dark:bg-gray-700 p-4 rounded hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                        >
                          <Link
                            to={`/profile/${request}`}
                            className="text-mal-blue hover:underline"
                          >
                            {request}
                          </Link>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 dark:text-gray-300">No outgoing friend requests</p>
                  )}
                </section>

                <section className="mb-8">
                  <h2 className="text-2xl font-bold mb-4 text-mal-blue dark:text-gray-200">Lists</h2>
                  <div className="flex gap-4 mb-4">
                    <select
                      value={selectedList}
                      onChange={(e) => setSelectedList(e.target.value)}
                      className="p-2 border rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                    >
                      <option value="">Select a List</option>
                      {lists.map((list) => (
                        <option key={list.list_name} value={list.list_name}>
                          {list.list_name} ({list.is_public ? 'Public' : 'Private'})
                        </option>
                      ))}
                    </select>
                    <select
                      value={selectedContentId}
                      onChange={(e) => setSelectedContentId(Number(e.target.value))}
                      className="p-2 border rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                    >
                      <option value="">Select Content</option>
                      {contents.map((content) => (
                        <option key={content.content_id} value={content.content_id}>
                          Content #{content.content_id} - {content.title}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAddToList}
                      className="bg-mal-blue text-white px-4 py-2 rounded hover:bg-mal-blue-dark"
                      disabled={!selectedList || !selectedContentId}
                    >
                      Add to List
                    </button>
                  </div>

                  <form onSubmit={handleCreateList} className="flex gap-4 items-center mb-6">
                    <input
                      type="text"
                      value={newListName}
                      onChange={(e) => setNewListName(e.target.value)}
                      placeholder="New list name"
                      className="p-2 border rounded flex-1 dark:bg-gray-600 dark:text-white dark:border-gray-500"
                      required
                    />
                    <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={isPrivate}
                        onChange={(e) => setIsPrivate(e.target.checked)}
                        className="form-checkbox h-4 w-4 text-mal-blue"
                      />
                      Private
                    </label>
                    <button
                      type="submit"
                      className="bg-mal-blue text-white px-4 py-2 rounded hover:bg-mal-blue-dark"
                    >
                      Create List
                    </button>
                  </form>
                </section>
              </>
            )}

            <section className="mb-8">
              <h2 className="text-2xl font-bold mb-4 text-mal-blue dark:text-gray-200">My Lists</h2>
              {lists
                .filter(list => isOwnProfile || list.is_public)
                .map((list) => (
                  <div key={list.list_name} className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xl font-semibold dark:text-gray-200">
                        {list.list_name} ({list.is_public ? 'Public' : 'Private'})
                      </h3>
                    </div>
                    <div className="flex overflow-x-auto gap-4 p-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
                      {listContents[list.list_name]?.length > 0 ? (
                        listContents[list.list_name]?.map((content) => (
                          <Link
                            key={content.content_id}
                            to={`/content/${content.content_id}`}
                            state={{ content }}
                            className="flex-shrink-0 w-72 bg-white dark:bg-gray-700 rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow"
                            style={{
                              backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.7)), url(${content.photo})`,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                            }}
                          >
                            <h4 className="text-xl font-semibold mb-2 dark:text-gray-200">{content.title}</h4>
                            <div className="flex gap-2 mb-2">
                              {content.category && (
                                <span className="bg-mal-blue text-white px-2 py-1 rounded text-sm">{content.category}</span>
                              )}
                              {content.genre && (
                                <span className="bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded text-sm dark:text-gray-200">{content.genre}</span>
                              )}
                            </div>
                            {content.description && (
                              <p className="text-gray-600 dark:text-gray-300 line-clamp-3">{content.description}</p>
                            )}
                          </Link>
                        ))
                      ) : (
                        <p className="text-gray-500 dark:text-gray-300 p-4">No items in this list</p>
                      )}
                    </div>
                  </div>
                ))}
              {lists.length === 0 && <p className="text-gray-500 dark:text-gray-300">No lists created yet</p>}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default ProfilePage;