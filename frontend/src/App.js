import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ServiceDashboard from './components/ServiceDashboard';
import TechnicianDashboard from './components/TechnicianDashboard';
import VehicleManagement from './components/VehicleManagement';
import VehicleAssignmentDashboard from './components/VehicleAssignmentDashboard';
import AppointmentBookings from './components/AppointmentBookings';
import CollisionRepairsAndDetailing from './components/CollisionRepairsAndDetailing';
import Inventory from './components/Inventory';
import Suppliers from './components/Suppliers';
import InventoryManager from './components/InventoryManager';
import BillingInvoicing from './components/BillingInvoicing';
import ManagerProfitSummary from './components/ManagerProfitSummary';
import Login from './components/Login';
import SignUp from './components/SignUp';
import AdminDashboard from './components/AdminDashboard';
import CustomerManagement from './components/CustomerManagement';
import LandingPage from './components/LandingPage';
import ReviewPage from './components/ReviewPage';
import ProtectedRoute from './components/ProtectedRoute';
import AdminProtectedRoute from './components/AdminProtectedRoute';

function PageLayout({ children }) {
    return (
        <>
            <Navbar />
            <main className="content-container">
                {children}
            </main>
        </>
    );
}

/**
 * Main App Component
 * 
 * Application routing with:
 * - Public routes (Login, SignUp, Home)
 * - Protected routes (authentication required)
 * - Manager-only routes (manager role required)
 * 
 * RBAC Implementation:
 * - Public users can only sign up as CUSTOMER
 * - Manager users can create any role via ManagerDashboard
 * - All role checks happen on backend + frontend
 */
function AppRoutes() {
    const { user } = useAuth();

    const getDefaultAuthenticatedRoute = () => {
        if (!user) {
            return '/login';
        }

        switch (user.role) {
            case 'MANAGER':
                return '/service-dashboard';
            case 'MECHANIC':
                return '/technician-dashboard';
            case 'INVENTORY_MANAGER':
                return '/inventory';
            default:
                return '/vehicles';
        }
    };

    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            
            {/* Root Route - Redirect authenticated users to their dashboard */}
            <Route 
                path="/" 
                element={
                    user ? <Navigate to={getDefaultAuthenticatedRoute()} replace /> : <LandingPage />
                } 
            />
            <Route path="/home" element={<PageLayout><HomePage /></PageLayout>} />
            
            {/* Protected Routes - Require authentication */}
            <Route 
                path="/vehicles" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <VehicleManagement />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/vehicle-assignment" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <VehicleAssignmentDashboard />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/service-dashboard" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <ServiceDashboard />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/technician-dashboard" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <TechnicianDashboard />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/bookings" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <AppointmentBookings />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/reviews" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <ReviewPage />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/collision-repairs" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <CollisionRepairsAndDetailing />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/inventory" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <Inventory />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/suppliers" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <Suppliers />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/inventory-manager" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <InventoryManager />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/customers" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <CustomerManagement />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            <Route 
                path="/billing" 
                element={
                    <ProtectedRoute>
                        <PageLayout>
                            <BillingInvoicing />
                        </PageLayout>
                    </ProtectedRoute>
                } 
            />
            
            {/* Manager-Only Routes */}
            <Route 
                path="/manager/dashboard" 
                element={
                    <AdminProtectedRoute>
                        <PageLayout>
                            <AdminDashboard />
                        </PageLayout>
                    </AdminProtectedRoute>
                } 
            />
            <Route
                path="/manager/summary"
                element={
                    <AdminProtectedRoute>
                        <PageLayout>
                            <ManagerProfitSummary />
                        </PageLayout>
                    </AdminProtectedRoute>
                }
            />
            
            {/* 404 Fallback */}
            <Route path="*" element={<Navigate to={getDefaultAuthenticatedRoute()} replace />} />
        </Routes>
    );
}

function HomePage() {
    const { user } = useAuth();

    // If authenticated, show Navbar and render component accordingly
    if (user) {
        return (
            <>
                <Hero />
            </>
        );
    }

    // If not authenticated, show Navbar and Hero for public view
    return (
        <>
            <Hero />
        </>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
