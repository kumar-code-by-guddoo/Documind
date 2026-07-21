# MongoDB Atlas Vector Search Index Setup

Must be done ONCE after the Atlas cluster is created.

## Option 1: Atlas UI

1. Go to your cluster → **Search** tab → **Create Search Index**
2. Choose **Atlas Vector Search** (not regular search)
3. Select database: `documind`, collection: `chunks`
4. Paste this JSON definition:

```json
{
  "name": "vector_index",
  "type": "vectorSearch",
  "definition": {
    "fields": [
      {
        "type": "vector",
        "path": "embedding",
        "numDimensions": 1024,
        "similarity": "cosine"
      },
      {
        "type": "filter",
        "path": "userId"
      },
      {
        "type": "filter",
        "path": "documentId"
      }
    ]
  }
}
```

5. Click **Create Search Index** and wait ~2 minutes for it to build.

## Option 2: Atlas CLI

```bash
# Install: https://www.mongodb.com/try/download/atlascli
atlas auth login
atlas clusters search indexes create \
  --clusterName <your-cluster> \
  --projectId <your-project> \
  --file atlas-vector-index.json
```

Where `atlas-vector-index.json` contains the JSON above.

## Verify

```bash
mongosh "mongodb+srv://..." --eval "
  db.chunks.aggregate([{
    \$vectorSearch: {
      index: 'vector_index',
      path: 'embedding',
      queryVector: Array.from({length: 1024}, () => 0),
      numCandidates: 10,
      limit: 3
    }
  }])
" --json
```

Should return an empty array (no data yet), not an error.

## Notes
- The index must be named exactly `vector_index` to match `VectorService.search()`
- Dimensions must be `1024` to match Voyage AI's `voyage-3` model output
- Similarity `cosine` is correct for normalized embeddings from Voyage AI
- If you change the embedding model, you must recreate the index with the correct dimensions
