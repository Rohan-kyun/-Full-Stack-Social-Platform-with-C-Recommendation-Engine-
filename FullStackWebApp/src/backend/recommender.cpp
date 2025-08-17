#include <iostream>
#include <cstdlib>
#include <string>
#include <pqxx/pqxx>
#include <vector>
#include <map>
#include <cmath>
#include <algorithm>
#include <set>
#include <ctime>

using namespace std;
using namespace pqxx;

// Database configuration structure
struct DBConfig
{
    string user;
    string host;
    string database;
    string password;
    int port;

    DBConfig()
    {

        const char *db_user = getenv("DB_USER");
        const char *db_host = getenv("DB_HOST");
        const char *db_name = getenv("DB_DATABASE");
        const char *db_pass = getenv("DB_PASSWORD");
        // I want to hardcode the port to 5432, give me code below
        const char *db_port;
        db_port = "5432";

        if (!db_user || !db_host || !db_name || !db_pass || !db_port)
        {
            throw runtime_error("Missing database configuration in environment variables");
        }

        user = db_user;
        host = db_host;
        database = db_name;
        password = db_pass;
        port = stoi(db_port);
    }
};

// Rating data structure
struct Rating
{
    string username;
    int content_id;
    double rating;
};

class RecommenderSystem
{
private:
    unique_ptr<connection> conn;

    void connectDatabase()
    {
        DBConfig config;
        string conn_str =
            "dbname=" + config.database + " " +
            "user=" + config.user + " " +
            "password=" + config.password + " " +
            "host=" + config.host + " " +
            "port=" + to_string(config.port);

        conn = make_unique<connection>(conn_str);

        if (!conn->is_open())
        {
            throw runtime_error("Failed to connect to database");
        }
    }

    void loadRatings()
    {
        work txn(*conn);
        result res = txn.exec("SELECT username, content_id, rating FROM ratings");

        for (const auto &row : res)
        {
            string user = row[0].as<string>();
            int contentId = row[1].as<int>();
            double rating = row[2].as<double>();
            userRatings[user][contentId] = rating;
        }
        txn.commit();
    }

public:
    map<string, map<int, double>> userRatings;
    RecommenderSystem()
    {
        connectDatabase();
        loadRatings();
    }

    double calculateSimilarity(const map<int, double> &userA, const map<int, double> &userB)
    {
        vector<int> commonItems;
        for (const auto &[itemId, _] : userA)
        {
            if (userB.count(itemId))
                commonItems.push_back(itemId);
        }

        if (commonItems.empty())
            return 0.0;

        double dotProduct = 0.0, normA = 0.0, normB = 0.0;
        for (int itemId : commonItems)
        {
            dotProduct += userA.at(itemId) * userB.at(itemId);
            normA += pow(userA.at(itemId), 2);
            normB += pow(userB.at(itemId), 2);
        }

        if (normA == 0 || normB == 0)
            return 0.0;
        return dotProduct / (sqrt(normA) * sqrt(normB));
    }

    vector<int> generateRecommendations(const string &targetUser)
    {
        const auto &targetRatings = userRatings[targetUser];

        // If user has rated fewer than 5 items, recommend randomly
        if (targetRatings.size() < 5)
        {
            // Get all content IDs from the dataset
            set<int> allContentIds;
            for (const auto &[user, ratings] : userRatings)
            {
                for (const auto &[contentId, _] : ratings)
                {
                    if (!targetRatings.count(contentId)) // Avoid already-rated
                        allContentIds.insert(contentId);
                }
            }

            // Convert to vector and shuffle
            vector<int> contentList(allContentIds.begin(), allContentIds.end());
            random_shuffle(contentList.begin(), contentList.end());

            // Return top N random recommendations (say 10)
            if (contentList.size() > 10)
                contentList.resize(10);
            return contentList;
        }

        // Otherwise proceed with similarity-based recommendation
        map<string, double> userSimilarities;
        for (const auto &[user, ratings] : userRatings)
        {
            if (user != targetUser)
            {
                userSimilarities[user] = calculateSimilarity(targetRatings, ratings);
            }
        }

        vector<tuple<string, double, size_t>> similarUsers;
        for (const auto &[user, similarity] : userSimilarities)
        {
            if (similarity > 0.5)
            {
                similarUsers.emplace_back(user, similarity, userRatings[user].size());
            }
        }

        sort(similarUsers.begin(), similarUsers.end(),
             [](const auto &a, const auto &b)
             {
                 if (get<1>(a) != get<1>(b))
                     return get<1>(a) > get<1>(b);
                 return get<2>(a) > get<2>(b);
             });

        map<int, pair<double, int>> candidateScores;
        for (const auto &[user, similarity, _] : similarUsers)
        {
            for (const auto &[contentId, rating] : userRatings[user])
            {
                if (!targetRatings.count(contentId))
                {
                    candidateScores[contentId].first += rating * similarity;
                    candidateScores[contentId].second++;
                }
            }
        }

        vector<pair<int, double>> rankedContent;
        for (const auto &[contentId, scores] : candidateScores)
        {
            if (scores.second > 0)
            {
                double weightedAvg = scores.first / scores.second;
                rankedContent.emplace_back(contentId, weightedAvg);
            }
        }

        sort(rankedContent.begin(), rankedContent.end(),
             [](const auto &a, const auto &b)
             { return a.second > b.second; });

        vector<int> recommendations;
        transform(rankedContent.begin(), rankedContent.end(),
                  back_inserter(recommendations),
                  [](const auto &pair)
                  { return pair.first; });

        return recommendations;
    }
};

int main(int argc, char *argv[])
{
    if (argc != 2)
    {
        cerr << "Usage: " << argv[0] << " <username>\n";
        return 1;
    }

    const string username = argv[1];
    srand(time(nullptr));

    try
    {
        RecommenderSystem recommender;
        vector<int> recommendations = recommender.generateRecommendations(username);

        cout << "Top recommendations for " << username << ":\n";
        for (int contentId : recommendations)
        {
            cout << "Content ID: " << contentId << "\n";
        }
    }
    catch (const exception &e)
    {
        cerr << "Error: " << e.what() << "\n";
        return 1;
    }

    return 0;
}