import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  List,
  ListItem,
  ListItemText,
  Paper,
  TextField,
  MenuItem,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

export default function ProfessionalNetworks() {
  const [selectedProfession, setSelectedProfession] = useState(null);
  const [newPost, setNewPost] = useState({ title: '', content: '', post_type: 'discussion' });
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: professionsData } = useQuery('professions', async () => {
    const response = await axios.get('/api/professions');
    return response.data;
  });

  const { data: postsData } = useQuery(
    ['profession-posts', selectedProfession],
    async () => {
      if (!selectedProfession) return null;
      const response = await axios.get(`/api/professions/${selectedProfession}/posts`);
      return response.data;
    },
    { enabled: !!selectedProfession }
  );

  const createPostMutation = useMutation(
    async ({ professionId, data }) => {
      const response = await axios.post(`/api/professions/${professionId}/posts`, data);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['profession-posts', selectedProfession]);
        setNewPost({ title: '', content: '', post_type: 'discussion' });
      },
    }
  );

  const handleCreatePost = () => {
    if (!newPost.title.trim() || !newPost.content.trim()) return;
    createPostMutation.mutate({
      professionId: selectedProfession,
      data: newPost,
    });
  };

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" component="h1" gutterBottom>
        Professional Networks
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
        <Paper sx={{ width: 300, p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Select Profession
          </Typography>
          <List>
            {professionsData?.professions?.map((prof) => (
              <ListItem
                key={prof.id}
                button
                selected={selectedProfession === prof.id}
                onClick={() => setSelectedProfession(prof.id)}
              >
                <ListItemText primary={prof.name} />
              </ListItem>
            ))}
          </List>
        </Paper>

        <Box sx={{ flexGrow: 1 }}>
          {selectedProfession ? (
            <>
              {user?.verified && user?.profession_id === selectedProfession ? (
                <Paper sx={{ p: 2, mb: 2 }}>
                  <Typography variant="h6" gutterBottom>
                    Create Post
                  </Typography>
                  <TextField
                    fullWidth
                    label="Title"
                    value={newPost.title}
                    onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                    margin="normal"
                  />
                  <TextField
                    fullWidth
                    multiline
                    rows={4}
                    label="Content"
                    value={newPost.content}
                    onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                    margin="normal"
                  />
                  <TextField
                    select
                    label="Post Type"
                    value={newPost.post_type}
                    onChange={(e) => setNewPost({ ...newPost, post_type: e.target.value })}
                    margin="normal"
                    sx={{ minWidth: 200 }}
                  >
                    <MenuItem value="discussion">Discussion</MenuItem>
                    <MenuItem value="job">Job Opportunity</MenuItem>
                    <MenuItem value="question">Question</MenuItem>
                    <MenuItem value="advice">Advice</MenuItem>
                  </TextField>
                  <Button
                    variant="contained"
                    onClick={handleCreatePost}
                    sx={{ mt: 2 }}
                    disabled={!newPost.title.trim() || !newPost.content.trim()}
                  >
                    Post
                  </Button>
                </Paper>
              ) : (
                <Paper sx={{ p: 2, mb: 2, bgcolor: 'info.light' }}>
                  <Typography>
                    {user?.verified
                      ? 'You can only post in your own profession network'
                      : 'Please verify your account to post'}
                  </Typography>
                </Paper>
              )}

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {postsData?.posts?.map((post) => (
                  <Card key={post.id}>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="h6">{post.title}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {post.country} • {post.post_type}
                      </Typography>
                      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                        {post.content}
                      </Typography>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            </>
          ) : (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary">
                Select a profession to view discussions
              </Typography>
            </Paper>
          )}
        </Box>
      </Box>
    </Container>
  );
}





