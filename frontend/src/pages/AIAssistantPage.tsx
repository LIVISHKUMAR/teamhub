import {
  Add as AddIcon,
  AutoAwesome as AiIcon,
  Send as SendIcon,
  VerifiedUserOutlined as LiveIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid2 as Grid,
  List,
  ListItemButton,
  ListItemText,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PriorityBadge, StatusBadge } from '../components/common/TaskBadges';
import { aiApi } from '../services/api/ai/aiApi';
import { extractErrorMessage } from '../services/api/axiosClient';
import type { NaturalLanguageSearchResponse } from '../types';
import { formatDateOnly } from '../utils/dateUtils';

const QUICK_PROMPTS = [
  'Show all high-priority tasks',
  'Which tasks are overdue?',
  'Which tasks should be addressed first?',
];

export function AIAssistantPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<NaturalLanguageSearchResponse[]>([]);
  const [activeResult, setActiveResult] = useState<NaturalLanguageSearchResponse | null>(null);

  const runSearch = async (searchText: string) => {
    const trimmed = searchText.trim();
    if (!trimmed) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const response = await aiApi.searchTasks(trimmed);
      setActiveResult(response);
      setHistory((prev) => [response, ...prev.filter((item) => item.query !== response.query)].slice(0, 8));
      setQuery('');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Failed to process natural-language search.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        TeamHub AI Assistant
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Your intelligent partner for managing work and making better decisions.
      </Typography>

      <Grid container spacing={2.5}>
        {/* Left Recent Queries Card */}
        <Grid size={{ xs: 12, md: 3 }}>
          <Card sx={{ height: '100%', minHeight: 480 }}>
            <CardContent sx={{ p: 2 }}>
              <Button
                variant="contained"
                fullWidth
                startIcon={<AddIcon />}
                onClick={() => {
                  setActiveResult(null);
                  setErrorMsg(null);
                  setQuery('');
                }}
                sx={{ mb: 2.5 }}
              >
                New conversation
              </Button>

              <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ px: 1, display: 'block', mb: 1 }}>
                Recent queries
              </Typography>

              <List disablePadding>
                {(history.length > 0 ? history.map((h) => h.query) : QUICK_PROMPTS).map((item) => {
                  const isSelected = activeResult?.query === item;
                  return (
                    <ListItemButton
                      key={item}
                      selected={isSelected}
                      onClick={() => {
                        const existing = history.find((h) => h.query === item);
                        if (existing) {
                          setActiveResult(existing);
                        } else {
                          runSearch(item);
                        }
                      }}
                      sx={{
                        borderRadius: 2,
                        mb: 0.5,
                        py: 0.75,
                        '&.Mui-selected': {
                          bgcolor: (theme) =>
                            theme.palette.mode === 'dark' ? 'rgba(99, 102, 241, 0.2)' : '#F1EFFF',
                          color: (theme) => (theme.palette.mode === 'dark' ? '#A5B4FC' : 'primary.main'),
                        },
                      }}
                    >
                      <ListItemText
                        primary={item}
                        primaryTypographyProps={{ noWrap: true, fontSize: 13, fontWeight: isSelected ? 600 : 400 }}
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Right Main Chat Area */}
        <Grid size={{ xs: 12, md: 9 }}>
          <Card sx={{ minHeight: 480, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

              {!activeResult && !loading && (
                <Box sx={{ py: 8, textAlign: 'center' }}>
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      bgcolor: (theme) =>
                        theme.palette.mode === 'dark' ? 'rgba(99, 102, 241, 0.2)' : '#F1EFFF',
                      color: (theme) => (theme.palette.mode === 'dark' ? '#A5B4FC' : 'primary.main'),
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mb: 2,
                    }}
                  >
                    <AiIcon />
                  </Box>
                  <Typography variant="h6" gutterBottom>
                    Ask anything about your workspace tasks
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Choose a suggested prompt below or type your own question. Results are always queried from live PostgreSQL records.
                  </Typography>
                </Box>
              )}

              {loading && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 4, justifyContent: 'center' }}>
                  <CircularProgress size={22} />
                  <Typography variant="body2" color="text.secondary">
                    Analyzing your query with TeamHub AI...
                  </Typography>
                </Box>
              )}

              {activeResult && !loading && (
                <>
                  {/* User Query Bubble */}
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Box
                      sx={{
                        px: 2.25,
                        py: 1.25,
                        borderRadius: 3,
                        bgcolor: 'primary.main',
                        color: '#fff',
                        maxWidth: '80%',
                      }}
                    >
                      <Typography variant="body2" fontWeight={600}>
                        {activeResult.query}
                      </Typography>
                    </Box>
                  </Box>

                  {/* AI Response Card */}
                  <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        bgcolor: '#F1EFFF',
                        color: 'primary.main',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <AiIcon sx={{ fontSize: 18 }} />
                    </Box>

                    <Box
                      sx={{
                        flexGrow: 1,
                        p: 2.5,
                        borderRadius: 3,
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: 'background.paper',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
                        <LiveIcon sx={{ fontSize: 15, color: 'primary.main' }} />
                        <Typography variant="caption" fontWeight={700} color="primary.main">
                          {!activeResult.aiAvailable
                            ? 'Safe Fallback Mode (AI Unavailable)'
                            : activeResult.intent === 'GENERAL_CHAT'
                              ? 'TeamHub AI Assistant'
                              : 'Live Workspace Data'}
                        </Typography>
                      </Box>

                      <Typography variant="body2" sx={{ mb: activeResult.intent === 'GENERAL_CHAT' ? 1.5 : 2, whiteSpace: 'pre-wrap' }}>
                        {activeResult.explanation}
                      </Typography>

                      {activeResult.intent !== 'GENERAL_CHAT' && (
                        <>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                            Matching Tasks ({activeResult.tasks.length})
                          </Typography>

                          {activeResult.tasks.length === 0 ? (
                            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                              No accessible tasks matched your query.
                            </Typography>
                          ) : (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, mb: 2 }}>
                              {activeResult.tasks.map((task, idx) => (
                                <Box
                                  key={task.id}
                                  sx={{
                                    p: 1.75,
                                    borderRadius: 2,
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 2,
                                    flexWrap: 'wrap',
                                  }}
                                >
                                  <Box>
                                    <Typography variant="body2" fontWeight={700} sx={{ mb: 0.75 }}>
                                      Task {idx + 1}: {task.title}
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                                      <PriorityBadge priority={task.priority} />
                                      <StatusBadge status={task.status} />
                                      {task.dueDate && (
                                        <Typography variant="caption" color="text.secondary">
                                          Due Date: {formatDateOnly(task.dueDate)}
                                        </Typography>
                                      )}
                                    </Box>
                                  </Box>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() => navigate(`/tasks/${task.id}`)}
                                    sx={{
                                      bgcolor: (theme) =>
                                        theme.palette.mode === 'dark' ? 'rgba(99, 102, 241, 0.16)' : '#F5F3FF',
                                      borderColor: (theme) =>
                                        theme.palette.mode === 'dark' ? 'rgba(129, 140, 248, 0.35)' : '#DDD6FE',
                                      color: (theme) => (theme.palette.mode === 'dark' ? '#A5B4FC' : 'primary.main'),
                                    }}
                                  >
                                    View Task
                                  </Button>
                                </Box>
                              ))}
                            </Box>
                          )}
                        </>
                      )}

                      <Typography variant="caption" color="text.secondary">
                        AI suggestions are generated from your actual task data. Always review recommendations before taking action.
                      </Typography>
                    </Box>
                  </Box>
                </>
              )}
            </CardContent>

            {/* Bottom Prompt Input Bar */}
            <Box sx={{ p: 2.5, borderTop: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
                {QUICK_PROMPTS.map((example) => (
                  <Chip
                    key={example}
                    label={example}
                    size="small"
                    variant="outlined"
                    onClick={() => runSearch(example)}
                    sx={{ cursor: 'pointer' }}
                  />
                ))}
              </Box>

              <Box
                component="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  runSearch(query);
                }}
                sx={{ display: 'flex', gap: 1.5 }}
              >
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Ask TeamHub AI about tasks, priorities, or team workload..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="contained"
                  endIcon={<SendIcon fontSize="small" />}
                  disabled={loading || !query.trim()}
                  sx={{ px: 2.5 }}
                >
                  Send
                </Button>
              </Box>
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
