            import React, { useState, useEffect } from "react";
            import { useNavigate } from "react-router-dom";
            import { signOut } from "firebase/auth";
            import { auth } from "../firebase";
            import { 
              MessageSquare, 
              TrendingUp, 
              BarChart3, 
              Upload, 
              Search, 
              User, 
              LogOut,
              Globe,
              Star,
              ThumbsUp,
              ThumbsDown,
              Minus,
              FileText,
              Settings,
              HelpCircle,
              Users,
              Database,
              Activity,
              Shield,
              Download,
              Eye,
              Trash2,
              Edit,
              Plus
            } from "lucide-react";
            import './AdminHomepage.css';

            function AdminHomepage() {
              const navigate = useNavigate();
              const [activeSection, setActiveSection] = useState('dashboard');
              
              // Mock data for admin dashboard
              const [systemStats, setSystemStats] = useState({
                totalUsers: 1247,
                totalAnalyses: 8934,
                activeUsers: 342,
                systemUptime: '99.9%'
              });

              const [recentActivity, setRecentActivity] = useState([
                {
                  id: 1,
                  user: 'john.doe@email.com',
                  action: 'Created analysis',
                  platform: 'Amazon',
                  product: 'Wireless Headphones',
                  timestamp: '2 hours ago'
                },
                {
                  id: 2,
                  user: 'jane.smith@email.com',
                  action: 'Uploaded dataset',
                  platform: 'Shopee',
                  product: 'Phone Accessories',
                  timestamp: '4 hours ago'
                },
                {
                  id: 3,
                  user: 'mike.wilson@email.com',
                  action: 'Exported report',
                  platform: 'Lazada',
                  product: 'Gaming Setup',
                  timestamp: '6 hours ago'
                }
              ]);

              const [usersList, setUsersList] = useState([
                {
                  id: 1,
                  email: 'john.doe@email.com',
                  name: 'John Doe',
                  joinDate: '2024-01-10',
                  lastActive: '2024-01-15',
                  analyses: 23,
                  status: 'active'
                },
                {
                  id: 2,
                  email: 'jane.smith@email.com',
                  name: 'Jane Smith',
                  joinDate: '2024-01-08',
                  lastActive: '2024-01-14',
                  analyses: 45,
                  status: 'active'
                },
                {
                  id: 3,
                  email: 'mike.wilson@email.com',
                  name: 'Mike Wilson',
                  joinDate: '2024-01-05',
                  lastActive: '2024-01-12',
                  analyses: 12,
                  status: 'inactive'
                }
              ]);

              const handleLogout = async () => {
                try {
                  await signOut(auth);
                  navigate("/login");
                } catch (error) {
                  console.error("Logout error:", error);
                }
              };

              const getSentimentIcon = (sentiment) => {
                switch (sentiment) {
                  case 'positive': return <ThumbsUp className="sentiment-icon positive" />;
                  case 'negative': return <ThumbsDown className="sentiment-icon negative" />;
                  default: return <Minus className="sentiment-icon neutral" />;
                }
              };

              return (
                <div className="admin-homepage">
                  {/* Navigation Sidebar */}
                  <aside className="sidebar">
                    <div className="sidebar-header">
                      <div className="logo-container">
                        <MessageSquare className="logo-icon" />
                        <span className="logo-text">Sentiview</span>
                        <span className="admin-badge">Admin</span>
                      </div>
                    </div>

                    <nav className="sidebar-nav">
                      <button 
                        className={`nav-item ${activeSection === 'dashboard' ? 'active' : ''}`}
                        onClick={() => setActiveSection('dashboard')}
                      >
                        <BarChart3 className="nav-icon" />
                        Dashboard
                      </button>
                      
                      <button 
                        className={`nav-item ${activeSection === 'users' ? 'active' : ''}`}
                        onClick={() => setActiveSection('users')}
                      >
                        <Users className="nav-icon" />
                        User Management
                      </button>
                      
                      <button 
                        className={`nav-item ${activeSection === 'system' ? 'active' : ''}`}
                        onClick={() => setActiveSection('system')}
                      >
                        <Database className="nav-icon" />
                        System Monitor
                      </button>
                      
                      <button 
                        className={`nav-item ${activeSection === 'activity' ? 'active' : ''}`}
                        onClick={() => setActiveSection('activity')}
                      >
                        <Activity className="nav-icon" />
                        Activity Logs
                      </button>
                      
                      <button 
                        className={`nav-item ${activeSection === 'analyze' ? 'active' : ''}`}
                        onClick={() => setActiveSection('analyze')}
                      >
                        <Search className="nav-icon" />
                        Analysis Tools
                      </button>
                      
                      <button 
                        className={`nav-item ${activeSection === 'reports' ? 'active' : ''}`}
                        onClick={() => setActiveSection('reports')}
                      >
                        <FileText className="nav-icon" />
                        Reports
                      </button>
                    </nav>

                    <div className="sidebar-footer">
                      <button className="nav-item">
                        <Settings className="nav-icon" />
                        Settings
                      </button>
                      <button className="nav-item">
                        <Shield className="nav-icon" />
                        Security
                      </button>
                      <button className="nav-item logout-btn" onClick={handleLogout}>
                        <LogOut className="nav-icon" />
                        Logout
                      </button>
                    </div>
                  </aside>

                  {/* Main Content */}
                  <main className="main-content">
                    {/* Header */}
                    <header className="main-header">
                      <div className="header-left">
                        <h1 className="page-title">
                          {activeSection === 'dashboard' && 'Admin Dashboard'}
                          {activeSection === 'users' && 'User Management'}
                          {activeSection === 'system' && 'System Monitor'}
                          {activeSection === 'activity' && 'Activity Logs'}
                          {activeSection === 'analyze' && 'Analysis Tools'}
                          {activeSection === 'reports' && 'Reports'}
                        </h1>
                        <p className="page-subtitle">Sentiview Administration Panel</p>
                      </div>
                      <div className="header-right">
                        <div className="user-profile admin">
                          <Shield className="profile-icon" />
                          <span className="profile-name">Administrator</span>
                        </div>
                      </div>
                    </header>

                    {/* Dashboard Content */}
                    {activeSection === 'dashboard' && (
                      <div className="dashboard-content">
                        {/* System Stats */}
                        <div className="stats-grid">
                          <div className="stat-card">
                            <div className="stat-icon users">
                              <Users />
                            </div>
                            <div className="stat-content">
                              <h3 className="stat-number">{systemStats.totalUsers.toLocaleString()}</h3>
                              <p className="stat-label">Total Users</p>
                            </div>
                          </div>
                          
                          <div className="stat-card">
                            <div className="stat-icon analyses">
                              <BarChart3 />
                            </div>
                            <div className="stat-content">
                              <h3 className="stat-number">{systemStats.totalAnalyses.toLocaleString()}</h3>
                              <p className="stat-label">Total Analyses</p>
                            </div>
                          </div>
                          
                          <div className="stat-card">
                            <div className="stat-icon active">
                              <Activity />
                            </div>
                            <div className="stat-content">
                              <h3 className="stat-number">{systemStats.activeUsers}</h3>
                              <p className="stat-label">Active Users (24h)</p>
                            </div>
                          </div>
                          
                          <div className="stat-card">
                            <div className="stat-icon uptime">
                              <Database />
                            </div>
                            <div className="stat-content">
                              <h3 className="stat-number">{systemStats.systemUptime}</h3>
                              <p className="stat-label">System Uptime</p>
                            </div>
                          </div>
                        </div>

                        {/* Recent Activity */}
                        <div className="content-section">
                          <div className="section-header">
                            <h2 className="section-title">Recent User Activity</h2>
                            <button 
                              className="view-all-btn"
                              onClick={() => setActiveSection('activity')}
                            >
                              View All Logs
                            </button>
                          </div>
                          
                          <div className="activity-list">
                            {recentActivity.map((activity) => (
                              <div key={activity.id} className="activity-item">
                                <div className="activity-icon">
                                  <User />
                                </div>
                                <div className="activity-content">
                                  <div className="activity-header">
                                    <span className="user-email">{activity.user}</span>
                                    <span className="activity-time">{activity.timestamp}</span>
                                  </div>
                                  <div className="activity-description">
                                    {activity.action} for <strong>{activity.product}</strong> on {activity.platform}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Quick Admin Actions */}
                        <div className="content-section">
                          <div className="section-header">
                            <h2 className="section-title">Quick Actions</h2>
                          </div>
                          
                          <div className="admin-actions">
                            <button 
                              className="action-card admin"
                              onClick={() => setActiveSection('users')}
                            >
                              <Users className="action-icon" />
                              <h3>Manage Users</h3>
                              <p>View and manage user accounts and permissions</p>
                            </button>
                            
                            <button 
                              className="action-card admin"
                              onClick={() => setActiveSection('system')}
                            >
                              <Database className="action-icon" />
                              <h3>System Monitor</h3>
                              <p>Check system performance and resource usage</p>
                            </button>
                            
                            <button 
                              className="action-card admin"
                              onClick={() => setActiveSection('reports')}
                            >
                              <FileText className="action-icon" />
                              <h3>Generate Reports</h3>
                              <p>Create comprehensive system and usage reports</p>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* User Management */}
                    {activeSection === 'users' && (
                      <div className="users-content">
                        <div className="content-section">
                          <div className="section-header">
                            <h2 className="section-title">User Management</h2>
                            <button className="add-user-btn">
                              <Plus className="btn-icon" />
                              Add User
                            </button>
                          </div>
                          
                          <div className="users-filters">
                            <input 
                              type="search" 
                              placeholder="Search users..."
                              className="search-input"
                            />
                            <select className="filter-select">
                              <option>All Status</option>
                              <option>Active</option>
                              <option>Inactive</option>
                              <option>Suspended</option>
                            </select>
                          </div>
                          
                          <div className="users-table">
                            <div className="table-header">
                              <span>User</span>
                              <span>Email</span>
                              <span>Join Date</span>
                              <span>Last Active</span>
                              <span>Analyses</span>
                              <span>Status</span>
                              <span>Actions</span>
                            </div>
                            
                            {usersList.map((user) => (
                              <div key={user.id} className="table-row">
                                <span className="user-info">
                                  <User className="user-avatar" />
                                  {user.name}
                                </span>
                                <span>{user.email}</span>
                                <span>{user.joinDate}</span>
                                <span>{user.lastActive}</span>
                                <span>{user.analyses}</span>
                                <span className={`status-badge ${user.status}`}>
                                  {user.status}
                                </span>
                                <div className="action-buttons">
                                  <button className="btn-small">
                                    <Eye className="btn-icon-small" />
                                    View
                                  </button>
                                  <button className="btn-small">
                                    <Edit className="btn-icon-small" />
                                    Edit
                                  </button>
                                  <button className="btn-small danger">
                                    <Trash2 className="btn-icon-small" />
                                    Delete
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* System Monitor */}
                    {activeSection === 'system' && (
                      <div className="system-content">
                        <div className="content-section">
                          <h2 className="section-title">System Performance</h2>
                          
                          <div className="system-metrics">
                            <div className="metric-card">
                              <h3>CPU Usage</h3>
                              <div className="metric-bar">
                                <div className="metric-fill" style={{width: '45%'}}></div>
                              </div>
                              <span className="metric-value">45%</span>
                            </div>
                            
                            <div className="metric-card">
                              <h3>Memory Usage</h3>
                              <div className="metric-bar">
                                <div className="metric-fill" style={{width: '62%'}}></div>
                              </div>
                              <span className="metric-value">62%</span>
                            </div>
                            
                            <div className="metric-card">
                              <h3>Database Load</h3>
                              <div className="metric-bar">
                                <div className="metric-fill" style={{width: '38%'}}></div>
                              </div>
                              <span className="metric-value">38%</span>
                            </div>
                            
                            <div className="metric-card">
                              <h3>API Requests/min</h3>
                              <div className="metric-number">1,247</div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="content-section">
                          <h2 className="section-title">Platform Statistics</h2>
                          
                          <div className="platform-stats">
                            {['Amazon', 'Yelp', 'Steam', 'Shopee', 'Lazada'].map((platform) => (
                              <div key={platform} className="platform-stat-card">
                                <div className="platform-header">
                                  <Globe className="platform-icon" />
                                  <h3>{platform}</h3>
                                </div>
                                <div className="platform-metrics">
                                  <div className="metric">
                                    <span className="metric-label">Analyses</span>
                                    <span className="metric-number">{Math.floor(Math.random() * 1000) + 100}</span>
                                  </div>
                                  <div className="metric">
                                    <span className="metric-label">Success Rate</span>
                                    <span className="metric-number">{(Math.random() * 20 + 80).toFixed(1)}%</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Activity Logs */}
                    {activeSection === 'activity' && (
                      <div className="activity-content">
                        <div className="content-section">
                          <div className="section-header">
                            <h2 className="section-title">Activity Logs</h2>
                            <button className="export-btn">
                              <Download className="btn-icon" />
                              Export Logs
                            </button>
                          </div>
                          
                          <div className="activity-filters">
                            <input type="date" className="date-input" />
                            <input type="date" className="date-input" />
                            <select className="filter-select">
                              <option>All Actions</option>
                              <option>User Login</option>
                              <option>Analysis Created</option>
                              <option>Data Upload</option>
                              <option>Report Export</option>
                            </select>
                          </div>
                          
                          <div className="activity-table">
                            <div className="table-header">
                              <span>Timestamp</span>
                              <span>User</span>
                              <span>Action</span>
                              <span>Platform</span>
                              <span>Details</span>
                              <span>Status</span>
                            </div>
                            
                            {recentActivity.concat(recentActivity).map((activity, index) => (
                              <div key={`${activity.id}-${index}`} className="table-row">
                                <span>{new Date().toLocaleDateString()} {activity.timestamp}</span>
                                <span>{activity.user}</span>
                                <span>{activity.action}</span>
                                <span className="platform-tag">{activity.platform}</span>
                                <span>{activity.product}</span>
                                <span className="status-badge success">Success</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Reports */}
                    {activeSection === 'reports' && (
                      <div className="reports-content">
                        <div className="content-section">
                          <h2 className="section-title">System Reports</h2>
                          
                          <div className="report-types">
                            <div className="report-card">
                              <div className="report-icon">
                                <Users />
                              </div>
                              <h3>User Activity Report</h3>
                              <p>Comprehensive report of user activities and engagement metrics</p>
                              <button className="generate-btn">Generate Report</button>
                            </div>
                            
                            <div className="report-card">
                              <div className="report-icon">
                                <BarChart3 />
                              </div>
                              <h3>Analysis Summary</h3>
                              <p>Statistical overview of sentiment analyses across all platforms</p>
                              <button className="generate-btn">Generate Report</button>
                            </div>
                            
                            <div className="report-card">
                              <div className="report-icon">
                                <Database />
                              </div>
                              <h3>System Performance</h3>
                              <p>Detailed system performance metrics and resource utilization</p>
                              <button className="generate-btn">Generate Report</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Analysis Tools (same as user but with admin privileges) */}
                    {activeSection === 'analyze' && (
                      <div className="analyze-content">
                        <div className="content-section">
                          <div className="admin-notice">
                            <Shield className="notice-icon" />
                            <div>
                              <h3>Administrator Analysis Tools</h3>
                              <p>You have full access to all analysis features and can manage system-wide analyses.</p>
                            </div>
                          </div>
                          
                          <div className="platform-selector">
                            <h2 className="section-title">Select Platform</h2>
                            <div className="platform-grid">
                              {['Amazon', 'Yelp', 'Steam', 'Shopee', 'Lazada'].map((platform) => (
                                <button key={platform} className="platform-card">
                                  <Globe className="platform-card-icon" />
                                  <span>{platform}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                          
                          <div className="input-section">
                            <h2 className="section-title">Analysis Configuration</h2>
                            <div className="admin-form-grid">
                              <input 
                                type="text" 
                                placeholder="Product name or URL"
                                className="form-input"
                              />
                              <select className="form-select">
                                <option>Analysis Type</option>
                                <option>Standard Sentiment</option>
                                <option>Detailed Emotion</option>
                                <option>Topic Modeling</option>
                              </select>
                              <button className="analyze-btn admin">
                                <Search className="btn-icon" />
                                Start Analysis
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </main>
                </div>
              );
            }

            export default AdminHomepage;