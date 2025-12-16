import React, { useState } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Card,
  CardContent,
  IconButton,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  ThumbUp as LikeIcon,
  Comment as CommentIcon,
  Share as ShareIcon,
  Send as SendIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { formatDistanceToNow } from 'date-fns';

export default function MainArena() {
  const [postContent, setPostContent] = useState('');
  const [category, setCategory] = useState('general');
  const [commentDialog, setCommentDialog] = useState(null);
  const [comment, setComment] = useState('');
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: postsData, isLoading } = useQuery('posts', async () => {
    const response = await axios.get('/api/posts');
    return response.data;
  });

  const createPostMutation = useMutation(
    async (data) => {
      const response = await axios.post('/api/posts', data);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('posts');
        setPostContent('');
      },
    }
  );

  const likeMutation = useMutation(
    async (postId) => {
      const response = await axios.post(`/api/posts/${postId}/like`);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('posts');
      },
    }
  );

  const commentMutation = useMutation(
    async ({ postId, content }) => {
      const response = await axios.post(`/api/posts/${postId}/comments`, { content });
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('posts');
        setComment('');
        setCommentDialog(null);
      },
    }
  );

  const handlePost = () => {
    if (!postContent.trim()) return;
    createPostMutation.mutate({ content: postContent, category });
  };

  const handleComment = () => {
    if (!comment.trim() || !commentDialog) return;
    commentMutation.mutate({ postId: commentDialog, content: comment });
  };

  if (isLoading) return <div>Loading...</div>;

  return (
    <Container maxWidth="md">
      <Typography variant="h4" component="h1" gutterBottom>
        Main Arena
      </Typography>

      {user?.verified ? (
        <Paper sx={{ p: 2, mb: 3 }}>
          <TextField
            fullWidth
            multiline
            rows={4}
            placeholder="What's on your mind?"
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            sx={{ mb: 2 }}
          />
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <TextField
              select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              size="small"
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="general">General</MenuItem>
              <MenuItem value="success">Success Story</MenuItem>
              <MenuItem value="help">Help Needed</MenuItem>
              <MenuItem value="advice">Advice</MenuItem>
              <MenuItem value="news">News</MenuItem>
              <MenuItem value="celebration">Celebration</MenuItem>
              <MenuItem value="opportunity">Opportunity</MenuItem>
              <MenuItem value="question">Question</MenuItem>
              <MenuItem value="warning">Warning/Alert</MenuItem>
            </TextField>
            <Button variant="contained" onClick={handlePost} disabled={!postContent.trim()}>
              Post
            </Button>
          </Box>
        </Paper>
      ) : (
        <Paper sx={{ p: 2, mb: 3, bgcolor: 'warning.light' }}>
          <Typography>
            Please verify your account to create posts and comments.
          </Typography>
        </Paper>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {postsData?.posts?.map((post) => (
          <Card key={post.id}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  {post.country} • {post.profession_name || 'Member'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                </Typography>
              </Box>
              <Typography variant="body1" sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>
                {post.content}
              </Typography>
              {post.hashtags && post.hashtags.length > 0 && (
                <Box sx={{ mb: 1 }}>
                  {post.hashtags.map((tag, idx) => (
                    <Typography
                      key={idx}
                      component="span"
                      sx={{ color: 'primary.main', mr: 1 }}
                    >
                      #{tag}
                    </Typography>
                  ))}
                </Box>
              )}
              <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                <IconButton
                  size="small"
                  color={post.is_liked ? 'primary' : 'default'}
                  onClick={() => likeMutation.mutate(post.id)}
                >
                  <LikeIcon />
                  <Typography variant="body2" sx={{ ml: 1 }}>
                    {post.likes_count || 0}
                  </Typography>
                </IconButton>
                <IconButton
                  size="small"
                  onClick={() => setCommentDialog(post.id)}
                >
                  <CommentIcon />
                  <Typography variant="body2" sx={{ ml: 1 }}>
                    {post.comments_count || 0}
                  </Typography>
                </IconButton>
                <IconButton size="small">
                  <ShareIcon />
                </IconButton>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Dialog open={!!commentDialog} onClose={() => setCommentDialog(null)}>
        <DialogTitle>Add Comment</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={4}
            placeholder="Write a comment..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCommentDialog(null)}>Cancel</Button>
          <Button onClick={handleComment} variant="contained" disabled={!comment.trim()}>
            Comment
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}





