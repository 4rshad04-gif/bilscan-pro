'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { 
  FileText, UploadCloud, Folder, Plus, Trash2, Edit3, 
  LogOut, ArrowLeft, Loader2, Calendar, DollarSign, FileDown, 
  User, Eye, ShieldAlert, Sparkles, Check, KeyRound, ArrowRight, ShieldCheck
} from 'lucide-react';

export default function Home() {
  // App Modes
  const [isDemo, setIsDemo] = useState(true);
  
  // Auth States
  const [session, setSession] = useState(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authSuccess, setAuthSuccess] = useState(null);

  // App States
  const [projects, setProjects] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [appError, setAppError] = useState(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals States
  const [showAddProject, setShowAddProject] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showEditExpense, setShowEditExpense] = useState(false);
  const [showReceiptViewer, setShowReceiptViewer] = useState(false);

  // Modal Form States
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  
  // Expense Form States
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [expenseReceiptUrl, setExpenseReceiptUrl] = useState('');
  const [expenseReceiptFile, setExpenseReceiptFile] = useState(null);
  const [expenseReceiptPreview, setExpenseReceiptPreview] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const [editingExpense, setEditingExpense] = useState(null);
  const [activeReceiptUrl, setActiveReceiptUrl] = useState('');

  const fileInputRef = useRef(null);
  const editFileInputRef = useRef(null);

  // 1. Detect if Supabase is properly configured
  useEffect(() => {
    const isConfigured = supabase !== null;
    setIsDemo(!isConfigured);
    
    if (isConfigured && supabase) {
      // Get initial session
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        if (session) fetchUserData(session.user.id);
        else setLoading(false);
      });

      // Listen for auth changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        if (session) fetchUserData(session.user.id);
        else {
          setProjects([]);
          setExpenses([]);
          setSelectedProject(null);
          setLoading(false);
        }
      });

      return () => {
        if (subscription) subscription.unsubscribe();
      };
    } else {
      // Demo Mode Init: Check LocalStorage for session
      const savedUser = localStorage.getItem('bilscan_user');
      if (savedUser) {
        setSession({ user: JSON.parse(savedUser) });
        loadDemoData();
      } else {
        setLoading(false);
      }
    }
  }, []);

  // 2. Fetch data (Supabase Mode)
  const fetchUserData = async (userId) => {
    if (!supabase) return;
    setLoading(true);
    setAppError(null);
    try {
      // Fetch projects
      const { data: projData, error: projErr } = await supabase
        .from('projects')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (projErr) throw projErr;
      setProjects(projData || []);

      // If a project was selected, refresh its expenses
      if (selectedProject) {
        const { data: expData, error: expErr } = await supabase
          .from('expenses')
          .select('*')
          .eq('project_id', selectedProject.id)
          .eq('user_id', userId)
          .order('payment_date', { ascending: false });

        if (expErr) throw expErr;
        setExpenses(expData || []);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setAppError('Failed to load data from database.');
    } finally {
      setLoading(false);
    }
  };

  // 3. Load data (Demo Mode)
  const loadDemoData = () => {
    setLoading(true);
    try {
      const demoProjects = JSON.parse(localStorage.getItem('bilscan_projects') || '[]');
      const demoExpenses = JSON.parse(localStorage.getItem('bilscan_expenses') || '[]');
      
      setProjects(demoProjects);
      if (selectedProject) {
        const filtered = demoExpenses.filter(e => e.project_id === selectedProject.id);
        setExpenses(filtered);
      }
    } catch (err) {
      console.error(err);
      setAppError('Failed to load local demo data.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger data reload when selected project changes
  useEffect(() => {
    if (session) {
      if (isDemo) {
        loadDemoData();
      } else {
        fetchUserData(session.user.id);
      }
    }
  }, [selectedProject]);

  // ==========================================
  // AUTHENTICATION LOGIC (Supabase & Demo)
  // ==========================================
  const handleAuth = async (e) => {
    e.preventDefault();
    if (!authEmail || !authPassword) return;
    
    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);

    try {
      if (isDemo) {
        // Demo Auth Simulation
        if (isSignUp) {
          if (!authName) {
            setAuthError('Please fill in your full name.');
            setAuthLoading(false);
            return;
          }
          const newUser = { id: 'demo-user-id', email: authEmail, user_metadata: { full_name: authName } };
          localStorage.setItem('bilscan_user', JSON.stringify(newUser));
          
          // Add default projects/expenses for nice onboarding
          const initialProjects = [
            { id: 'p1', user_id: newUser.id, name: 'New House Renovation', description: 'Expenses for building house & kitchen extensions', created_at: new Date().toISOString() },
            { id: 'p2', user_id: newUser.id, name: 'Car Maintenance', description: 'Monthly servicing and parts replacement logs', created_at: new Date().toISOString() }
          ];
          const initialExpenses = [
            { id: 'e1', project_id: 'p1', user_id: newUser.id, description: 'Aircond Deposit & Installation', amount: 1250.00, payment_date: '2026-06-15', receipt_url: '', created_at: new Date().toISOString() },
            { id: 'e2', project_id: 'p1', user_id: newUser.id, description: 'Cement & Brick hardware supplies', amount: 450.80, payment_date: '2026-06-20', receipt_url: '', created_at: new Date().toISOString() }
          ];
          localStorage.setItem('bilscan_projects', JSON.stringify(initialProjects));
          localStorage.setItem('bilscan_expenses', JSON.stringify(initialExpenses));

          setAuthSuccess('Registration successful! Logging you in...');
          setIsSignUp(false);
        } else {
          const savedUser = { id: 'demo-user-id', email: authEmail, user_metadata: { full_name: authEmail.split('@')[0].toUpperCase() } };
          localStorage.setItem('bilscan_user', JSON.stringify(savedUser));
          setSession({ user: savedUser });
          window.location.reload();
        }
      } else {
        // Supabase Real Auth
        if (isSignUp) {
          const { error } = await supabase.auth.signUp({
            email: authEmail,
            password: authPassword,
            options: {
              data: {
                full_name: authName
              }
            }
          });
          if (error) throw error;
          setAuthSuccess('Sign up successful! Please check your email for confirmation link.');
        } else {
          const { error } = await supabase.auth.signInWithPassword({
            email: authEmail,
            password: authPassword
          });
          if (error) throw error;
        }
      }
    } catch (err) {
      setAuthError(err.message || 'An authentication error occurred.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isDemo || !supabase) {
      localStorage.removeItem('bilscan_user');
      setSession(null);
    } else {
      await supabase.auth.signOut();
    }
  };

  // ==========================================
  // PROJECT ACTIONS
  // ==========================================
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projectName.trim()) return;

    try {
      if (isDemo) {
        const newProj = {
          id: 'proj_' + Math.random().toString(36).substr(2, 9),
          user_id: session.user.id,
          name: projectName,
          description: projectDesc,
          created_at: new Date().toISOString()
        };
        const updated = [newProj, ...projects];
        localStorage.setItem('bilscan_projects', JSON.stringify(updated));
        setProjects(updated);
      } else {
        if (!supabase) throw new Error("Supabase client is not initialized.");
        const { error } = await supabase.from('projects').insert([
          { name: projectName, description: projectDesc }
        ]);
        if (error) throw error;
        await fetchUserData(session.user.id);
      }
      
      // Reset form & close modal
      setProjectName('');
      setProjectDesc('');
      setShowAddProject(false);
    } catch (err) {
      alert(err.message || 'Failed to create project.');
    }
  };

  // ==========================================
  // OCR & FILE HANDLING LOGIC
  // ==========================================
  const handleFileChange = (e, isEditMode = false) => {
    const file = e.target.files[0];
    if (!file) return;

    setExpenseReceiptFile(file);
    
    // Create local preview URL
    const reader = new FileReader();
    reader.onloadend = () => {
      setExpenseReceiptPreview(reader.result);
    };
    reader.readAsDataURL(file);

    // Auto-trigger OCR scan
    triggerOCR(file);
  };

  const triggerOCR = async (file) => {
    setIsScanning(true);
    setScanStatus('Uploading image...');
    
    try {
      // 1. Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise((resolve) => {
        reader.onloadend = () => resolve(reader.result);
      });
      reader.readAsDataURL(file);
      const base64String = await base64Promise;
      
      setScanStatus('AI is scanning bill and extracting details...');

      // 2. Call API route /api/scan
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: base64String,
          mimeType: file.type
        })
      });

      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Failed to scan image.');

      // 3. Prefill form with OCR results
      if (data.description) setExpenseDesc(data.description);
      if (data.amount) setExpenseAmount(data.amount);
      if (data.payment_date) setExpenseDate(data.payment_date);

      setScanStatus('AI Scan successful!');
    } catch (err) {
      console.error(err);
      // Fallback (Mock scanner in Demo mode)
      if (isDemo) {
        setScanStatus('No API Key. Running simulated scan...');
        await new Promise(r => setTimeout(r, 2000));
        
        const mockTitles = ['Aircond Servicing bill', 'Grocery receipt', 'Hardware supplies (screws & cement)', 'TNB Electric Bill'];
        const mockTitle = mockTitles[Math.floor(Math.random() * mockTitles.length)];
        const mockPrice = (Math.random() * 400 + 50).toFixed(2);
        
        setExpenseDesc(mockTitle);
        setExpenseAmount(mockPrice);
        setExpenseDate(new Date().toISOString().split('T')[0]);
        setScanStatus('Simulated scan completed!');
      } else {
        alert(err.message || 'AI Scan failed. Please enter the details manually.');
        setScanStatus('Scanning failed.');
      }
    } finally {
      setIsScanning(false);
    }
  };

  // ==========================================
  // EXPENSE ACTIONS
  // ==========================================
  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseDesc.trim() || !expenseAmount) return;

    setLoading(true);
    try {
      let finalReceiptUrl = '';

      if (isDemo) {
        finalReceiptUrl = expenseReceiptPreview || '';
        
        const newExp = {
          id: 'exp_' + Math.random().toString(36).substr(2, 9),
          project_id: selectedProject.id,
          user_id: session.user.id,
          description: expenseDesc,
          amount: parseFloat(expenseAmount),
          payment_date: expenseDate,
          receipt_url: finalReceiptUrl,
          created_at: new Date().toISOString()
        };

        const allExpenses = JSON.parse(localStorage.getItem('bilscan_expenses') || '[]');
        const updated = [newExp, ...allExpenses];
        localStorage.setItem('bilscan_expenses', JSON.stringify(updated));
        
        const filtered = updated.filter(e => e.project_id === selectedProject.id);
        setExpenses(filtered);
      } else {
        if (!supabase) throw new Error("Supabase client is not initialized.");
        if (expenseReceiptFile) {
          const fileExt = expenseReceiptFile.name.split('.').pop();
          const fileName = `${session.user.id}/${Date.now()}.${fileExt}`;
          const filePath = `${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('receipts')
            .upload(filePath, expenseReceiptFile);

          if (uploadError) throw uploadError;

          const { data: { publicUrl } } = supabase.storage
            .from('receipts')
            .getPublicUrl(filePath);
          
          finalReceiptUrl = publicUrl;
        }

        const { error } = await supabase.from('expenses').insert([
          {
            project_id: selectedProject.id,
            description: expenseDesc,
            amount: parseFloat(expenseAmount),
            payment_date: expenseDate,
            receipt_url: finalReceiptUrl
          }
        ]);

        if (error) throw error;
        await fetchUserData(session.user.id);
      }

      resetExpenseForm();
      setShowAddExpense(false);
    } catch (err) {
      alert(err.message || 'Failed to save expense record.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateExpense = async (e) => {
    e.preventDefault();
    if (!editingExpense || !expenseDesc.trim() || !expenseAmount) return;

    setLoading(true);
    try {
      let finalReceiptUrl = expenseReceiptUrl;

      if (isDemo) {
        // If a new file was uploaded during edit, use it
        if (expenseReceiptPreview) {
          finalReceiptUrl = expenseReceiptPreview;
        }

        const allExpenses = JSON.parse(localStorage.getItem('bilscan_expenses') || '[]');
        const updated = allExpenses.map(item => {
          if (item.id === editingExpense.id) {
            return {
              ...item,
              description: expenseDesc,
              amount: parseFloat(expenseAmount),
              payment_date: expenseDate,
              receipt_url: finalReceiptUrl
            };
          }
          return item;
        });

        localStorage.setItem('bilscan_expenses', JSON.stringify(updated));
        setExpenses(updated.filter(e => e.project_id === selectedProject.id));
      } else {
        if (!supabase) throw new Error("Supabase client is not initialized.");
        
        // Handle new file upload during editing
        if (expenseReceiptFile) {
          const fileExt = expenseReceiptFile.name.split('.').pop();
          const fileName = `${session.user.id}/${Date.now()}.${fileExt}`;
          const filePath = `${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('receipts')
            .upload(filePath, expenseReceiptFile);

          if (uploadError) throw uploadError;

          const { data: { publicUrl } } = supabase.storage
            .from('receipts')
            .getPublicUrl(filePath);
          
          finalReceiptUrl = publicUrl;
        }

        const { error } = await supabase
          .from('expenses')
          .update({
            description: expenseDesc,
            amount: parseFloat(expenseAmount),
            payment_date: expenseDate,
            receipt_url: finalReceiptUrl
          })
          .eq('id', editingExpense.id);

        if (error) throw error;
        await fetchUserData(session.user.id);
      }

      resetExpenseForm();
      setShowEditExpense(false);
    } catch (err) {
      alert(err.message || 'Failed to update expense record.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!confirm('Are you sure you want to delete this expense record?')) return;
    
    setLoading(true);
    try {
      if (isDemo) {
        const allExpenses = JSON.parse(localStorage.getItem('bilscan_expenses') || '[]');
        const updated = allExpenses.filter(item => item.id !== id);
        localStorage.setItem('bilscan_expenses', JSON.stringify(updated));
        setExpenses(updated.filter(e => e.project_id === selectedProject.id));
      } else {
        if (!supabase) throw new Error("Supabase client is not initialized.");
        const { error } = await supabase
          .from('expenses')
          .delete()
          .eq('id', id);

        if (error) throw error;
        await fetchUserData(session.user.id);
      }
    } catch (err) {
      alert(err.message || 'Failed to delete expense record.');
    } finally {
      setLoading(false);
    }
  };

  const resetExpenseForm = () => {
    setExpenseDesc('');
    setExpenseAmount('');
    setExpenseDate(new Date().toISOString().split('T')[0]);
    setExpenseReceiptFile(null);
    setExpenseReceiptPreview(null);
    setExpenseReceiptUrl('');
    setEditingExpense(null);
    setIsScanning(false);
    setScanStatus('');
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    setExpenseDesc(expense.description);
    setExpenseAmount(expense.amount);
    setExpenseDate(expense.payment_date);
    setExpenseReceiptUrl(expense.receipt_url || '');
    setExpenseReceiptPreview(expense.receipt_url || null);
    setExpenseReceiptFile(null);
    setShowEditExpense(true);
  };

  // ==========================================
  // PDF GENERATION
  // ==========================================
  const handleGeneratePDF = async () => {
    if (!selectedProject || expenses.length === 0) return;
    
    try {
      const { jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');
      
      const doc = new jsPDF();
      const primaryColor = [99, 102, 241]; // Indigo
      
      // Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(31, 41, 55); 
      doc.text("BilScan Pro", 14, 20);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(107, 114, 128); 
      doc.text("Project Expenditure Summary Report", 14, 25);
      
      // Divider line
      doc.setDrawColor(229, 231, 235);
      doc.line(14, 28, 196, 28);
      
      // Project Details Card
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(17, 24, 39); 
      doc.text(`Project: ${selectedProject.name}`, 14, 38);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(75, 85, 99); 
      doc.text(`Description: ${selectedProject.description || 'No description provided'}`, 14, 44);
      doc.text(`Account Owner: ${session.user.user_metadata?.full_name || session.user.email}`, 14, 50);
      doc.text(`Printed Date: ${new Date().toLocaleDateString('en-US')}`, 14, 56);
      
      // Total amount box
      const totalAmount = filteredExpenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
      doc.setFillColor(243, 244, 246); 
      doc.rect(140, 33, 56, 25, 'F');
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.text("TOTAL EXPENDITURE", 143, 40);
      
      doc.setFontSize(15);
      doc.setTextColor(79, 70, 229); 
      doc.text(`RM ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 143, 50);
      
      // Table Header & Rows
      const tableHeaders = [['Date', 'Expense Description', 'Amount (RM)']];
      const tableRows = filteredExpenses.map(e => [
        new Date(e.payment_date).toLocaleDateString('en-US'),
        e.description,
        parseFloat(e.amount).toFixed(2)
      ]);
      
      autoTable(doc, {
        startY: 65,
        head: tableHeaders,
        body: tableRows,
        theme: 'striped',
        headStyles: {
          fillColor: primaryColor,
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 10
        },
        bodyStyles: {
          fontSize: 9,
          textColor: [55, 65, 81]
        },
        columnStyles: {
          0: { cellWidth: 35 },
          1: { cellWidth: 115 },
          2: { cellWidth: 35, halign: 'right' }
        },
        alternateRowStyles: {
          fillColor: [249, 250, 251]
        }
      });
      
      const cleanFileName = selectedProject.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      doc.save(`BilScan_Report_${cleanFileName}.pdf`);
    } catch (err) {
      console.error(err);
      alert('Error building PDF file.');
    }
  };

  // Helper filters
  const filteredExpenses = expenses.filter(e => {
    const matchesSearch = e.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStart = startDate ? e.payment_date >= startDate : true;
    const matchesEnd = endDate ? e.payment_date <= endDate : true;
    return matchesSearch && matchesStart && matchesEnd;
  });

  if (loading && !session) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '1rem' }}>
        <Loader2 size={40} className="animate-spin" style={{ color: 'var(--primary)' }} />
        <p style={{ color: 'var(--text-secondary)' }}>Loading BilScan Pro...</p>
      </div>
    );
  }

  // ==========================================
  // VIEW: AUTHENTICATION
  // ==========================================
  if (!session) {
    return (
      <div className="container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '1rem' }}>
        
        {/* Demo Mode Notice */}
        {isDemo && (
          <div className="card" style={{ maxWidth: '450px', width: '100%', marginBottom: '1.5rem', border: '1px solid rgba(245, 158, 11, 0.3)', background: 'rgba(245, 158, 11, 0.05)' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <ShieldAlert style={{ color: 'var(--warning)', flexShrink: 0 }} size={22} />
              <div>
                <h4 style={{ color: 'var(--warning)', fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.25rem' }}>Demo Mode Active (Local Database)</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                  Please set up the <strong>.env.local</strong> file with Supabase credentials for cloud synchronization and login. Currently, all data is saved locally on your browser (LocalStorage).
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '450px', padding: '2.5rem 2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, background: 'linear-gradient(135deg, #fff 0%, var(--primary) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', marginBottom: '0.5rem' }}>
              <Sparkles size={28} style={{ color: 'var(--primary)' }} /> BilScan Pro
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {isSignUp ? 'Register an account to record expenses' : 'Scan AI receipts & manage project expense bills'}
            </p>
          </div>

          <form onSubmit={handleAuth}>
            {authError && (
              <div style={{ padding: '0.75rem 1rem', background: 'var(--danger-glow)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '10px', color: '#fca5a5', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                {authError}
              </div>
            )}
            
            {authSuccess && (
              <div style={{ padding: '0.75rem 1rem', background: 'var(--success-glow)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '10px', color: '#a7f3d0', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                {authSuccess}
              </div>
            )}

            {isSignUp && (
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div style={{ position: 'relative' }}>
                  <User size={18} style={{ position: 'absolute', left: '12px', top: '13px', color: 'var(--text-muted)' }} />
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. Arshad"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    style={{ paddingLeft: '2.5rem' }}
                    required
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <User size={18} style={{ position: 'absolute', left: '12px', top: '13px', color: 'var(--text-muted)' }} />
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="name@email.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.75rem' }}>
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <KeyRound size={18} style={{ position: 'absolute', left: '12px', top: '13px', color: 'var(--text-muted)' }} />
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.9rem' }} disabled={authLoading}>
              {authLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Please wait...
                </>
              ) : isSignUp ? (
                <>
                  Register Account
                  <ArrowRight size={18} />
                </>
              ) : (
                <>
                  Log In
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>
              {isSignUp ? 'Already have an account?' : 'Don\'t have an account yet?'}
            </span>{' '}
            <button 
              type="button" 
              onClick={() => { setIsSignUp(!isSignUp); setAuthError(null); setAuthSuccess(null); }}
              style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer', padding: 0 }}
            >
              {isSignUp ? 'Log In' : 'Sign Up Now'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: MAIN APPLICATION (Dashboard or Project)
  // ==========================================
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Top Navbar */}
      <header className="glass-header">
        <div className="header-content">
          <div className="logo-group" style={{ cursor: 'pointer' }} onClick={() => setSelectedProject(null)}>
            <Sparkles size={24} style={{ color: 'var(--primary)' }} />
            <span>BilScan Pro</span>
            {isDemo && (
              <span className="badge badge-success" style={{ fontSize: '0.65rem', padding: '0.15rem 0.5rem', background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)', borderColor: 'rgba(245, 158, 11, 0.3)' }}>
                Demo Local
              </span>
            )}
            {!isDemo && (
              <span className="badge badge-success" style={{ fontSize: '0.65rem', padding: '0.15rem 0.5rem' }}>
                <ShieldCheck size={10} style={{ marginRight: '3px' }} /> Cloud Sync
              </span>
            )}
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ textAlign: 'right', display: 'none', flexDirection: 'column' }} className="user-profile-desktop">
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{session.user.user_metadata?.full_name || 'User'}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{session.user.email}</span>
            </div>
            <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              <LogOut size={16} />
              Log Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="container animate-fade-in" style={{ flex: 1 }}>
        
        {/* Banner notifying environment variables setup */}
        {isDemo && (
          <div className="card" style={{ marginBottom: '2rem', border: '1px solid rgba(245, 158, 11, 0.3)', background: 'rgba(245, 158, 11, 0.04)', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <ShieldAlert style={{ color: 'var(--warning)', flexShrink: 0 }} size={24} />
              <div>
                <h4 style={{ color: 'var(--warning)', fontWeight: 600, fontSize: '0.95rem' }}>You are running in Demo Mode</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Data is saved locally in your browser. Check the <code>supabase-schema.sql</code> file in the workspace directory to set up the cloud database.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 1: DASHBOARD (No project selected) */}
        {!selectedProject ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.25rem' }}>Welcome Back, {session.user.user_metadata?.full_name || 'User'}</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Manage and track your project expenses in one place.</p>
              </div>
              <button onClick={() => setShowAddProject(true)} className="btn btn-primary">
                <Plus size={18} />
                New Project
              </button>
            </div>

            {/* Stats Dashboard Grid */}
            <div className="stats-grid">
              <div className="card">
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: '0.5rem' }}>Active Projects</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: '2rem', fontWeight: 700 }}>{projects.length}</span>
                  <Folder size={28} style={{ color: 'var(--primary)', opacity: 0.6 }} />
                </div>
              </div>
              <div className="card">
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: '0.5rem' }}>Account Separation</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-success" style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}>
                    {isDemo ? 'Private (Local)' : 'Private (Supabase RLS)'}
                  </span>
                  <Check size={28} style={{ color: 'var(--success)', opacity: 0.6 }} />
                </div>
              </div>
            </div>

            {/* Projects list */}
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>Active Projects</h3>
            
            {projects.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', borderStyle: 'dashed' }}>
                <Folder size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem', strokeWidth: 1.5 }} />
                <h4 style={{ marginBottom: '0.5rem' }}>No projects found</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                  Create your first project (like "House Construction" or "Utility Repairs") to start recording expenses.
                </p>
                <button onClick={() => setShowAddProject(true)} className="btn btn-primary">
                  <Plus size={18} />
                  Create First Project
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
                {projects.map((project) => (
                  <div 
                    key={project.id} 
                    className="card" 
                    style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', minHeight: '180px' }}
                    onClick={() => setSelectedProject(project)}
                  >
                    <div>
                      <h4 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem', color: 'white' }}>{project.name}</h4>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: '1.4', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                        {project.description || 'No description provided.'}
                      </p>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Created: {new Date(project.created_at).toLocaleDateString('en-US')}
                      </span>
                      <span style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        Open Project <ArrowRight size={14} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          
          /* VIEW 2: PROJECT DETAIL (Manage receipts & scan) */
          <div>
            {/* Header / Back */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <button onClick={() => setSelectedProject(null)} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', borderRadius: '8px' }}>
                <ArrowLeft size={16} />
                Dashboard
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.25rem', color: 'white' }}>{selectedProject.name}</h2>
                <p style={{ color: 'var(--text-secondary)' }}>{selectedProject.description || 'Manage receipts and expenses for this project.'}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button onClick={handleGeneratePDF} className="btn btn-secondary" disabled={expenses.length === 0} style={{ opacity: expenses.length === 0 ? 0.5 : 1 }}>
                  <FileDown size={18} />
                  Print PDF
                </button>
                <button onClick={() => setShowAddExpense(true)} className="btn btn-primary">
                  <UploadCloud size={18} />
                  Scan / Add Bill
                </button>
              </div>
            </div>

            {/* Stats row for current project */}
            <div className="stats-grid" style={{ marginBottom: '2rem' }}>
              <div className="card" style={{ borderLeft: '4px solid var(--primary)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: '0.5rem' }}>Total Expenditure</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: '2.25rem', fontWeight: 800, color: 'white' }}>
                    RM {filteredExpenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                  <DollarSign size={24} style={{ color: 'var(--primary)' }} />
                </div>
              </div>
              <div className="card">
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: '0.5rem' }}>Receipts Tracked</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: '2.25rem', fontWeight: 800 }}>{filteredExpenses.length} files</span>
                  <FileText size={24} style={{ color: 'var(--success)' }} />
                </div>
              </div>
            </div>

            {/* Filter and search actions */}
            <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.5rem' }}>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ flex: 1, minWidth: '240px' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="Search expenses..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Calendar size={16} style={{ color: 'var(--text-muted)' }} />
                    <input 
                      type="date" 
                      className="form-input" 
                      style={{ padding: '0.5rem', width: 'auto', fontSize: '0.85rem' }} 
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <span style={{ color: 'var(--text-muted)' }}>to</span>
                  <input 
                    type="date" 
                    className="form-input" 
                    style={{ padding: '0.5rem', width: 'auto', fontSize: '0.85rem' }}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                  {(startDate || endDate || searchTerm) && (
                    <button 
                      onClick={() => { setStartDate(''); setEndDate(''); setSearchTerm(''); }}
                      className="btn btn-secondary" 
                      style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Expenses List Table */}
            {filteredExpenses.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                <FileText size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem', strokeWidth: 1.5 }} />
                <h4 style={{ marginBottom: '0.5rem' }}>No expense records found</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto' }}>
                  Click <strong>Scan / Add Bill</strong> to upload a receipt image or manually key in details.
                </p>
              </div>
            ) : (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th style={{ textAlign: 'right' }}>Amount (RM)</th>
                      <th style={{ textAlign: 'center' }}>Receipt</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.map((exp) => (
                      <tr key={exp.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>{new Date(exp.payment_date).toLocaleDateString('en-US')}</td>
                        <td style={{ fontWeight: 500, color: 'white' }}>{exp.description}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600, color: '#f3f4f6' }}>
                          RM {parseFloat(exp.amount).toFixed(2)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {exp.receipt_url ? (
                            <button 
                              onClick={() => { setActiveReceiptUrl(exp.receipt_url); setShowReceiptViewer(true); }}
                              className="btn btn-secondary" 
                              style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                            >
                              <Eye size={12} /> View
                            </button>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No receipt</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                            <button 
                              onClick={() => openEditModal(exp)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.25rem' }}
                              title="Edit Record"
                            >
                              <Edit3 size={16} />
                            </button>
                            <button 
                              onClick={() => handleDeleteExpense(exp.id)}
                              style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem' }}
                              title="Delete Record"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{ padding: '2rem 1.5rem', borderTop: '1px solid var(--border-color)', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4rem' }}>
        <p>© 2026 BilScan Pro. Powered by Next.js, Gemini AI, and Supabase Cloud.</p>
      </footer>

      {/* ==========================================
          MODALS SECTION
         ========================================== */}

      {/* MODAL 1: CREATE PROJECT */}
      {showAddProject && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'white' }}>Create New Project</h3>
              <button onClick={() => setShowAddProject(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleCreateProject}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Project Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. Dapur Renovations" 
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    required 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description / Keterangan</label>
                  <textarea 
                    className="form-input" 
                    rows={4} 
                    placeholder="Brief details about project purpose..." 
                    value={projectDesc}
                    onChange={(e) => setProjectDesc(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowAddProject(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">Create Project</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SCAN / ADD EXPENSE */}
      {showAddExpense && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'white' }}>Scan or Add Bill</h3>
              <button onClick={() => { setShowAddExpense(false); resetExpenseForm(); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleAddExpense}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                
                {/* Left Side: Upload & OCR status */}
                <div>
                  <label className="form-label">Receipt Image / Bill</label>
                  
                  {!expenseReceiptPreview ? (
                    <div 
                      className="upload-dropzone" 
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadCloud size={32} style={{ color: 'var(--primary)', marginBottom: '0.75rem' }} />
                      <h5 style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>Upload Receipt</h5>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Click or drag file here</p>
                    </div>
                  ) : (
                    <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)', height: '220px', background: 'black', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <img 
                        src={expenseReceiptPreview} 
                        alt="Receipt preview" 
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} 
                      />
                      <button 
                        type="button" 
                        onClick={() => { setExpenseReceiptFile(null); setExpenseReceiptPreview(null); }}
                        style={{ position: 'absolute', top: '8px', right: '8px', padding: '0.4rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px' }}
                        className="btn btn-danger"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={fileInputRef} 
                    style={{ display: 'none' }} 
                    onChange={(e) => handleFileChange(e, false)} 
                  />

                  {/* OCR AI Scanning Progress */}
                  {(isScanning || scanStatus) && (
                    <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: isScanning ? 'rgba(99, 102, 241, 0.05)' : 'rgba(16, 185, 129, 0.05)', border: `1px solid ${isScanning ? 'rgba(99, 102, 241, 0.2)' : 'rgba(16, 185, 129, 0.2)'}`, borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {isScanning ? (
                        <Loader2 size={16} className="animate-spin" style={{ color: 'var(--primary)' }} />
                      ) : (
                        <Check size={16} style={{ color: 'var(--success)' }} />
                      )}
                      <span style={{ fontSize: '0.85rem', color: isScanning ? 'var(--text-primary)' : '#34d399' }}>{scanStatus}</span>
                    </div>
                  )}
                </div>

                {/* Right Side: Expense Fields */}
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div className="form-group">
                    <label className="form-label">Expense Description</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Aircond Service Bill" 
                      value={expenseDesc}
                      onChange={(e) => setExpenseDesc(e.target.value)}
                      required 
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Amount (RM)</label>
                    <div style={{ position: 'relative' }}>
                      <span style={{ position: 'absolute', left: '12px', top: '12px', fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-muted)' }}>RM</span>
                      <input 
                        type="number" 
                        step="0.01" 
                        className="form-input" 
                        placeholder="0.00" 
                        value={expenseAmount}
                        onChange={(e) => setExpenseAmount(e.target.value)}
                        style={{ paddingLeft: '2.5rem' }}
                        required 
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Payment Date</label>
                    <input 
                      type="date" 
                      className="form-input" 
                      value={expenseDate}
                      onChange={(e) => setExpenseDate(e.target.value)}
                      required 
                    />
                  </div>
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => { setShowAddExpense(false); resetExpenseForm(); }} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isScanning}>Save Record</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: EDIT EXPENSE & ADD/UPDATE RECEIPT */}
      {showEditExpense && editingExpense && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'white' }}>Update Expense Record</h3>
              <button onClick={() => { setShowEditExpense(false); resetExpenseForm(); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleUpdateExpense}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                
                {/* Left Side: Upload / Change receipt */}
                <div>
                  <label className="form-label">Receipt Image / Bill</label>
                  
                  {!expenseReceiptPreview ? (
                    <div 
                      className="upload-dropzone" 
                      onClick={() => editFileInputRef.current?.click()}
                    >
                      <UploadCloud size={32} style={{ color: 'var(--primary)', marginBottom: '0.75rem' }} />
                      <h5 style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>Attach Receipt</h5>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Click to upload/add receipt now</p>
                    </div>
                  ) : (
                    <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)', height: '220px', background: 'black', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <img 
                        src={expenseReceiptPreview} 
                        alt="Receipt preview" 
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} 
                      />
                      <button 
                        type="button" 
                        onClick={() => { setExpenseReceiptFile(null); setExpenseReceiptPreview(null); setExpenseReceiptUrl(''); }}
                        style={{ position: 'absolute', top: '8px', right: '8px', padding: '0.4rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px' }}
                        className="btn btn-danger"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={editFileInputRef} 
                    style={{ display: 'none' }} 
                    onChange={(e) => handleFileChange(e, true)} 
                  />

                  {/* OCR AI Scanning Progress during edit */}
                  {(isScanning || scanStatus) && (
                    <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: isScanning ? 'rgba(99, 102, 241, 0.05)' : 'rgba(16, 185, 129, 0.05)', border: `1px solid ${isScanning ? 'rgba(99, 102, 241, 0.2)' : 'rgba(16, 185, 129, 0.2)'}`, borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {isScanning ? (
                        <Loader2 size={16} className="animate-spin" style={{ color: 'var(--primary)' }} />
                      ) : (
                        <Check size={16} style={{ color: 'var(--success)' }} />
                      )}
                      <span style={{ fontSize: '0.85rem', color: isScanning ? 'var(--text-primary)' : '#34d399' }}>{scanStatus}</span>
                    </div>
                  )}
                </div>

                {/* Right Side: Fields */}
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div className="form-group">
                    <label className="form-label">Expense Description</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={expenseDesc}
                      onChange={(e) => setExpenseDesc(e.target.value)}
                      required 
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Amount (RM)</label>
                    <div style={{ position: 'relative' }}>
                      <span style={{ position: 'absolute', left: '12px', top: '12px', fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-muted)' }}>RM</span>
                      <input 
                        type="number" 
                        step="0.01" 
                        className="form-input" 
                        value={expenseAmount}
                        onChange={(e) => setExpenseAmount(e.target.value)}
                        style={{ paddingLeft: '2.5rem' }}
                        required 
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Payment Date</label>
                    <input 
                      type="date" 
                      className="form-input" 
                      value={expenseDate}
                      onChange={(e) => setExpenseDate(e.target.value)}
                      required 
                    />
                  </div>
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => { setShowEditExpense(false); resetExpenseForm(); }} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isScanning}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: VIEW RECEIPT */}
      {showReceiptViewer && (
        <div className="modal-overlay" onClick={() => setShowReceiptViewer(false)}>
          <div className="modal-content" style={{ maxWidth: '600px', background: 'transparent', border: 'none', boxShadow: 'none' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
              <button 
                onClick={() => setShowReceiptViewer(false)} 
                className="btn btn-secondary" 
                style={{ borderRadius: '50%', width: '36px', height: '36px', padding: 0, minWidth: 'unset', color: 'white', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.2)' }}
              >
                ×
              </button>
            </div>
            <div style={{ background: '#0b0f19', padding: '1rem', borderRadius: '16px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px', maxHeight: '80vh', overflow: 'hidden' }}>
              <img 
                src={activeReceiptUrl} 
                alt="Receipt Full View" 
                style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }} 
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
