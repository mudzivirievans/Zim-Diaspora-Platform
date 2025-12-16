import React from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { formatDistanceToNow } from 'date-fns';

export default function AdminDashboard() {
  const queryClient = useQueryClient();

  const { data: dashboardData } = useQuery('admin-dashboard', async () => {
    const response = await axios.get('/api/admin/dashboard');
    return response.data;
  });

  const { data: moderationQueue } = useQuery('moderation-queue', async () => {
    const response = await axios.get('/api/admin/moderation-queue', {
      params: { status: 'pending' },
    });
    return response.data;
  });

  const { data: verificationRequests } = useQuery('verification-requests', async () => {
    const response = await axios.get('/api/admin/verification-requests', {
      params: { status: 'pending' },
    });
    return response.data;
  });

  const reviewModerationMutation = useMutation(
    async ({ id, action, action_taken }) => {
      const response = await axios.post(`/api/admin/moderation-queue/${id}/review`, {
        action,
        action_taken,
      });
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('moderation-queue');
      },
    }
  );

  const reviewVerificationMutation = useMutation(
    async ({ id, action }) => {
      const response = await axios.post(`/api/admin/verification-requests/${id}/review`, {
        action,
      });
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('verification-requests');
      },
    }
  );

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" component="h1" gutterBottom>
        Admin Dashboard
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Total Users
              </Typography>
              <Typography variant="h4">{dashboardData?.stats?.total_users || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Verified Users
              </Typography>
              <Typography variant="h4">{dashboardData?.stats?.verified_users || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Total Posts
              </Typography>
              <Typography variant="h4">{dashboardData?.stats?.total_posts || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Pending Moderation
              </Typography>
              <Typography variant="h4">
                {dashboardData?.stats?.pending_moderation || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Pending Verification Requests
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>User</TableCell>
                    <TableCell>Country</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {verificationRequests?.requests?.slice(0, 5).map((request) => (
                    <TableRow key={request.id}>
                      <TableCell>{request.email || request.phone}</TableCell>
                      <TableCell>{request.country}</TableCell>
                      <TableCell>
                        {formatDistanceToNow(new Date(request.created_at), { addSuffix: true })}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          color="success"
                          onClick={() =>
                            reviewVerificationMutation.mutate({ id: request.id, action: 'approve' })
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          onClick={() =>
                            reviewVerificationMutation.mutate({ id: request.id, action: 'reject' })
                          }
                        >
                          Reject
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Moderation Queue
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Type</TableCell>
                    <TableCell>Reason</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {moderationQueue?.queue?.slice(0, 5).map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Chip label={item.content_type} size="small" />
                      </TableCell>
                      <TableCell>{item.reason}</TableCell>
                      <TableCell>
                        {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          onClick={() =>
                            reviewModerationMutation.mutate({
                              id: item.id,
                              action: 'approve',
                              action_taken: 'approved',
                            })
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          onClick={() =>
                            reviewModerationMutation.mutate({
                              id: item.id,
                              action: 'ban',
                              action_taken: 'banned',
                            })
                          }
                        >
                          Ban
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}





