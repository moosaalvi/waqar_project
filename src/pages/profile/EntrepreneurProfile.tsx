import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { MessageCircle, Users, Calendar, Building2, MapPin, UserCircle, FileText, DollarSign, Send, X } from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { Entrepreneur } from '../../types';

export const EntrepreneurProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser } = useAuth();
  
  // Fetch entrepreneur data
  const [entrepreneur, setEntrepreneur] = React.useState<Entrepreneur | null>(null);
  const [profileData, setProfileData] = React.useState<any>({});
  const [loading, setLoading] = React.useState(true);
  const [collaborationRequests, setCollaborationRequests] = React.useState<any[]>([]);
  const [requestLoading, setRequestLoading] = React.useState(false);

  React.useEffect(() => {
    const load = async () => {
      if (!id) return setEntrepreneur(null);
      try {
        const userRes = await (await import('../../api/api')).users.get(id);
        setEntrepreneur(userRes);
        
        // Try to load profile data, but don't fail if it's not available
        try {
          const profileRes = await (await import('../../api/api')).profile.get(id);
          setProfileData(profileRes);
        } catch (profileErr) {
          // Profile data might not be available, use empty object
          setProfileData({});
        }
      } catch (err) {
        setEntrepreneur(null);
        setProfileData({});
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  // Load collaboration requests if current user is investor
  React.useEffect(() => {
    const loadCollaborationRequests = async () => {
      if (currentUser?.role === 'investor' && currentUser.id) {
        try {
          const requests = await (await import('../../api/api')).collaboration.fromInvestor(currentUser.id);
          setCollaborationRequests(requests);
        } catch (error) {
          console.error('Error loading collaboration requests:', error);
        }
      }
    };
    loadCollaborationRequests();
  }, [currentUser]);

  if (loading) return <div className="text-center py-12">Loading...</div>
  if (!entrepreneur || entrepreneur.role !== 'entrepreneur') {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900">Entrepreneur not found</h2>
        <p className="text-gray-600 mt-2">The entrepreneur profile you're looking for doesn't exist or has been removed.</p>
        <Link to="/dashboard/investor">
          <Button variant="outline" className="mt-4">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }
  
  const isCurrentUser = currentUser?.id === entrepreneur.id;
  const isInvestor = currentUser?.role === 'investor';
  
  // Check if the current investor has already sent a request to this entrepreneur
  const hasRequestedCollaboration = isInvestor && id 
    ? collaborationRequests.some(req => req.entrepreneurId === id && req.status === 'pending')
    : false;
  
  const handleSendRequest = async () => {
    if (isInvestor && currentUser && id && !hasRequestedCollaboration) {
      setRequestLoading(true);
      try {
        await (await import('../../api/api')).collaboration.create(
          currentUser.id,
          id,
          `I'm interested in learning more about ${entrepreneur.startupName} and would like to explore potential investment opportunities.`
        );
        
        // Reload collaboration requests to update the state
        const requests = await (await import('../../api/api')).collaboration.fromInvestor(currentUser.id);
        setCollaborationRequests(requests);
      } catch (error) {
        console.error('Error sending collaboration request:', error);
        alert('Failed to send collaboration request. Please try again.');
      } finally {
        setRequestLoading(false);
      }
    }
  };

  const handleCancelRequest = async () => {
    if (isInvestor && currentUser && id && hasRequestedCollaboration) {
      setRequestLoading(true);
      try {
        const requestToCancel = collaborationRequests.find(req => req.entrepreneurId === id && req.status === 'pending');
        if (requestToCancel) {
          await (await import('../../api/api')).collaboration.updateStatus(requestToCancel.id, 'cancelled');
          
          // Reload collaboration requests to update the state
          const requests = await (await import('../../api/api')).collaboration.fromInvestor(currentUser.id);
          setCollaborationRequests(requests);
        }
      } catch (error) {
        console.error('Error cancelling collaboration request:', error);
        alert('Failed to cancel collaboration request. Please try again.');
      } finally {
        setRequestLoading(false);
      }
    }
  };
  
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Profile header */}
      <Card>
        <CardBody className="sm:flex sm:items-start sm:justify-between p-6">
          <div className="sm:flex sm:space-x-6">
            <Avatar
              src={entrepreneur.avatarUrl}
              alt={entrepreneur.name}
              size="xl"
              status={entrepreneur.isOnline ? 'online' : 'offline'}
              className="mx-auto sm:mx-0"
            />
            
            <div className="mt-4 sm:mt-0 text-center sm:text-left">
              <h1 className="text-2xl font-bold text-gray-900">{entrepreneur.name}</h1>
              <p className="text-gray-600 flex items-center justify-center sm:justify-start mt-1">
                <Building2 size={16} className="mr-1" />
                Founder at {entrepreneur.startupName}
              </p>
              
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start mt-3">
                <Badge variant="primary">{entrepreneur.industry}</Badge>
                <Badge variant="gray">
                  <MapPin size={14} className="mr-1" />
                  {entrepreneur.location}
                </Badge>
                <Badge variant="accent">
                  <Calendar size={14} className="mr-1" />
                  Founded {entrepreneur.foundedYear}
                </Badge>
                <Badge variant="secondary">
                  <Users size={14} className="mr-1" />
                  {entrepreneur.teamSize} team members
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="mt-6 sm:mt-0 flex flex-col sm:flex-row gap-2 justify-center sm:justify-end">
            {!isCurrentUser && (
              <>
                <Link to={`/chat/${entrepreneur.id}`}>
                  <Button
                    variant="outline"
                    leftIcon={<MessageCircle size={18} />}
                  >
                    Message
                  </Button>
                </Link>
                
                {isInvestor && (
                  <Button
                    leftIcon={hasRequestedCollaboration ? <X size={18} /> : <Send size={18} />}
                    variant={hasRequestedCollaboration ? "outline" : "primary"}
                    disabled={requestLoading}
                    onClick={hasRequestedCollaboration ? handleCancelRequest : handleSendRequest}
                  >
                    {requestLoading ? 'Processing...' : hasRequestedCollaboration ? 'Cancel Request' : 'Request Collaboration'}
                  </Button>
                )}
              </>
            )}
            
            {isCurrentUser && (
              <Link to="/profile/edit">
                <Button
                  variant="outline"
                  leftIcon={<UserCircle size={18} />}
                >
                  Edit Profile
                </Button>
              </Link>
            )}
          </div>
        </CardBody>
      </Card>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content - left side */}
        <div className="lg:col-span-2 space-y-6">
          {/* About */}
          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">About</h2>
            </CardHeader>
            <CardBody>
              <p className="text-gray-700">{entrepreneur.bio}</p>
            </CardBody>
          </Card>
          
          {/* Startup Description */}
          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Startup Overview</h2>
            </CardHeader>
            <CardBody>
              <div className="space-y-4">
                <div>
                  <h3 className="text-md font-medium text-gray-900">Problem Statement</h3>
                  <p className="text-gray-700 mt-1">
                    {entrepreneur?.pitchSummary?.split('.')[0]}.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-md font-medium text-gray-900">Solution</h3>
                  <p className="text-gray-700 mt-1">
                    {entrepreneur.pitchSummary}
                  </p>
                </div>
                
                <div>
                  <h3 className="text-md font-medium text-gray-900">Market Opportunity</h3>
                  <p className="text-gray-700 mt-1">
                    The {entrepreneur.industry} market is experiencing significant growth, with a projected CAGR of 14.5% through 2027. Our solution addresses key pain points in this expanding market.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-md font-medium text-gray-900">Competitive Advantage</h3>
                  <p className="text-gray-700 mt-1">
                    Unlike our competitors, we offer a unique approach that combines innovative technology with deep industry expertise, resulting in superior outcomes for our customers.
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>
          
          {/* Team */}
          <Card>
            <CardHeader className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Team</h2>
              <span className="text-sm text-gray-500">{profileData.team?.length || entrepreneur?.teamSize || 0} members</span>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {profileData.team?.map((member: any) => (
                  <div key={member.id} className="flex items-center p-3 border border-gray-200 rounded-md">
                    <Avatar
                      src={member.avatarUrl}
                      alt={member.name}
                      size="md"
                      className="mr-3"
                    />
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">{member.name}</h3>
                      <p className="text-xs text-gray-500">{member.role}</p>
                    </div>
                  </div>
                )) || entrepreneur?.team?.map((member: any) => (
                  <div key={member.id} className="flex items-center p-3 border border-gray-200 rounded-md">
                    <Avatar
                      src={member.avatarUrl}
                      alt={member.name}
                      size="md"
                      className="mr-3"
                    />
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">{member.name}</h3>
                      <p className="text-xs text-gray-500">{member.role}</p>
                    </div>
                  </div>
                )) || (
                  <>
                    <div className="flex items-center p-3 border border-gray-200 rounded-md">
                      <Avatar
                        src={entrepreneur?.avatarUrl}
                        alt={entrepreneur?.name}
                        size="md"
                        className="mr-3"
                      />
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">{entrepreneur?.name}</h3>
                        <p className="text-xs text-gray-500">Founder & CEO</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center p-3 border border-gray-200 rounded-md">
                      <Avatar
                        src="https://images.pexels.com/photos/2379005/pexels-photo-2379005.jpeg"
                        alt="Team Member"
                        size="md"
                        className="mr-3"
                      />
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">Alex Johnson</h3>
                        <p className="text-xs text-gray-500">CTO</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center p-3 border border-gray-200 rounded-md">
                      <Avatar
                        src="https://images.pexels.com/photos/773371/pexels-photo-773371.jpeg"
                        alt="Team Member"
                        size="md"
                        className="mr-3"
                      />
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">Jessica Chen</h3>
                        <p className="text-xs text-gray-500">Head of Product</p>
                      </div>
                    </div>
                    
                    {(entrepreneur?.teamSize || 0) > 3 && (
                      <div className="flex items-center justify-center p-3 border border-dashed border-gray-200 rounded-md">
                        <p className="text-sm text-gray-500">+ {(entrepreneur.teamSize || 0) - 3} more team members</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </CardBody>
          </Card>
        </div>
        
        {/* Sidebar - right side */}
        <div className="space-y-6">
          {/* Funding Details */}
          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Funding</h2>
            </CardHeader>
            <CardBody>
              <div className="space-y-4">
                <div>
                  <span className="text-sm text-gray-500">Current Round</span>
                  <div className="flex items-center mt-1">
                    <DollarSign size={18} className="text-accent-600 mr-1" />
                    <p className="text-lg font-semibold text-gray-900">{profileData.funding?.currentRound || entrepreneur?.funding?.currentRound || entrepreneur?.fundingNeeded}</p>
                  </div>
                </div>
                
                <div>
                  <span className="text-sm text-gray-500">Valuation</span>
                  <p className="text-md font-medium text-gray-900">{profileData.funding?.valuation || entrepreneur?.funding?.valuation || '$8M - $12M'}</p>
                </div>
                
                <div>
                  <span className="text-sm text-gray-500">Previous Funding</span>
                  <p className="text-md font-medium text-gray-900">{profileData.funding?.previousFunding || entrepreneur?.funding?.previousFunding || '$750K Seed (2022)'}</p>
                </div>
                
                <div className="pt-3 border-t border-gray-100">
                  <span className="text-sm text-gray-500">Funding Timeline</span>
                  <div className="mt-2 space-y-2">
                    {(profileData.funding?.timeline || entrepreneur?.funding?.timeline)?.map((item: any, index: number) => (
                      <div key={index} className="flex justify-between items-center">
                        <span className="text-xs font-medium">{item.round}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          item.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {item.status === 'completed' ? 'Completed' : 'In Progress'}
                        </span>
                      </div>
                    )) || (
                      <>
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-medium">Pre-seed</span>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">Completed</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-medium">Seed</span>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">Completed</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-medium">Series A</span>
                          <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">In Progress</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
          
          {/* Documents */}
          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Documents</h2>
            </CardHeader>
            <CardBody>
              <div className="space-y-3">
                {(profileData.documents || entrepreneur?.documents)?.map((doc: any) => (
                  <div key={doc.id} className="flex items-center p-3 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors">
                    <div className="p-2 bg-primary-50 rounded-md mr-3">
                      <FileText size={18} className="text-primary-700" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-gray-900">{doc.name}</h3>
                      <p className="text-xs text-gray-500">Updated {new Date(doc.updatedAt).toLocaleDateString()}</p>
                    </div>
                    <Button variant="outline" size="sm">View</Button>
                  </div>
                )) || (
                  <>
                    <div className="flex items-center p-3 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors">
                      <div className="p-2 bg-primary-50 rounded-md mr-3">
                        <FileText size={18} className="text-primary-700" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-gray-900">Pitch Deck</h3>
                        <p className="text-xs text-gray-500">Updated 2 months ago</p>
                      </div>
                      <Button variant="outline" size="sm">View</Button>
                    </div>
                    
                    <div className="flex items-center p-3 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors">
                      <div className="p-2 bg-primary-50 rounded-md mr-3">
                        <FileText size={18} className="text-primary-700" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-gray-900">Business Plan</h3>
                        <p className="text-xs text-gray-500">Updated 1 month ago</p>
                      </div>
                      <Button variant="outline" size="sm">View</Button>
                    </div>
                    
                    <div className="flex items-center p-3 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors">
                      <div className="p-2 bg-primary-50 rounded-md mr-3">
                        <FileText size={18} className="text-primary-700" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-gray-900">Financial Projections</h3>
                        <p className="text-xs text-gray-500">Updated 2 weeks ago</p>
                      </div>
                      <Button variant="outline" size="sm">View</Button>
                    </div>
                  </>
                )}
              </div>
              
              {!isCurrentUser && isInvestor && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-sm text-gray-500">
                    Request access to detailed documents and financials by sending a collaboration request.
                  </p>
                  
                  {!hasRequestedCollaboration ? (
                    <Button
                      className="mt-3 w-full"
                      onClick={handleSendRequest}
                    >
                      Request Collaboration
                    </Button>
                  ) : (
                    <Button
                      className="mt-3 w-full"
                      disabled
                    >
                      Request Sent
                    </Button>
                  )}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};