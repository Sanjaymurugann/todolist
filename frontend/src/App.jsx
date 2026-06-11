import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Check, 
  Plus, 
  Trash2, 
  Edit2, 
  Search, 
  Sparkles, 
  ListTodo, 
  AlertCircle
} from 'lucide-react';
import './App.css';

const API_BASE_URL = 'http://localhost:8080/api/todos';

function App() {
  const [todos, setTodos] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const editInputRef = useRef(null);

  // Show a status toast
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Fetch todos from backend
  const fetchTodos = useCallback(async () => {
    try {
      const response = await fetch(API_BASE_URL);
      if (!response.ok) throw new Error('Failed to fetch from backend');
      const data = await response.json();
      setTodos(data);
      setIsOffline(false);
    } catch (err) {
      console.warn('Backend server is offline, enabling demo mode:', err);
      setIsOffline(true);
      showToast('Backend offline. Running in Demo Mode (in-memory client only).', 'warning');
      // Initialize with sample items if empty and offline
      setTodos(prev => {
        if (prev.length === 0) {
          return [
            { id: '1', title: 'Design a stunning Todo UI', completed: true },
            { id: '2', title: 'Build Spring Boot REST API', completed: true },
            { id: '3', title: 'Connect React to Spring Boot backend', completed: false },
            { id: '4', title: 'Implement task filters and stats', completed: false }
          ];
        }
        return prev;
      });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTodos();
  }, [fetchTodos]);

  // Add a new todo
  const handleAddTodo = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      showToast('Task title cannot be empty!', 'error');
      return;
    }

    const tempTodo = {
      title: newTitle.trim(),
      completed: false
    };

    if (isOffline) {
      const localTodo = {
        ...tempTodo,
        id: Date.now().toString()
      };
      setTodos([...todos, localTodo]);
      setNewTitle('');
      showToast('Task added locally (Demo Mode)');
    } else {
      try {
        const response = await fetch(API_BASE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tempTodo)
        });
        if (!response.ok) throw new Error('Failed to add task');
        const createdTodo = await response.json();
        setTodos([...todos, createdTodo]);
        setNewTitle('');
        showToast('Task created successfully');
      } catch {
        showToast('Error saving task to backend', 'error');
      }
    }
  };

  // Toggle todo completion
  const handleToggleTodo = async (todo) => {
    const updatedTodo = { ...todo, completed: !todo.completed };

    if (isOffline) {
      setTodos(todos.map(t => t.id === todo.id ? updatedTodo : t));
      showToast(updatedTodo.completed ? 'Task completed!' : 'Task active again');
    } else {
      try {
        const response = await fetch(`${API_BASE_URL}/${todo.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedTodo)
        });
        if (!response.ok) throw new Error('Failed to update task');
        const savedTodo = await response.json();
        setTodos(todos.map(t => t.id === todo.id ? savedTodo : t));
        showToast(savedTodo.completed ? 'Task completed!' : 'Task active again');
      } catch {
        showToast('Error updating task status', 'error');
      }
    }
  };

  // Start editing mode
  const startEditing = (todo) => {
    setEditingId(todo.id);
    setEditingTitle(todo.title);
    setTimeout(() => {
      if (editInputRef.current) {
        editInputRef.current.focus();
        editInputRef.current.select();
      }
    }, 50);
  };

  // Save inline edit
  const handleSaveEdit = async (id) => {
    if (!editingTitle.trim()) {
      showToast('Task title cannot be empty!', 'error');
      return;
    }

    const todoToUpdate = todos.find(t => t.id === id);
    if (!todoToUpdate) return;
    const updatedTodo = { ...todoToUpdate, title: editingTitle.trim() };

    if (isOffline) {
      setTodos(todos.map(t => t.id === id ? updatedTodo : t));
      setEditingId(null);
      showToast('Task renamed');
    } else {
      try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedTodo)
        });
        if (!response.ok) throw new Error('Failed to save edit');
        const savedTodo = await response.json();
        setTodos(todos.map(t => t.id === id ? savedTodo : t));
        setEditingId(null);
        showToast('Task updated successfully');
      } catch {
        showToast('Error updating task title', 'error');
      }
    }
  };

  // Handle key press in editing mode
  const handleEditKeyDown = (e, id) => {
    if (e.key === 'Enter') {
      handleSaveEdit(id);
    } else if (e.key === 'Escape') {
      setEditingId(null);
    }
  };

  // Delete todo
  const handleDeleteTodo = async (id) => {
    if (isOffline) {
      setTodos(todos.filter(t => t.id !== id));
      showToast('Task removed locally');
    } else {
      try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
          method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete task');
        setTodos(todos.filter(t => t.id !== id));
        showToast('Task deleted successfully');
      } catch {
        showToast('Error deleting task', 'error');
      }
    }
  };

  // Filter & Search computation
  const filteredTodos = todos
    .filter(todo => {
      if (filter === 'active') return !todo.completed;
      if (filter === 'completed') return todo.completed;
      return true;
    })
    .filter(todo => 
      todo.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

  // Statistics calculation
  const totalCount = todos.length;
  const completedCount = todos.filter(t => t.completed).length;
  const percentComplete = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="todo-app animate-fade-in">
      {/* Toast Notification */}
      {toast && (
        <div className={`alert-toast ${toast.type === 'error' ? 'error' : toast.type === 'warning' ? 'warning' : 'success'}`} id="toast-notification">
          {toast.type === 'error' ? (
            <AlertCircle size={18} color="#f43f5e" />
          ) : toast.type === 'warning' ? (
            <AlertCircle size={18} color="#f59e0b" />
          ) : (
            <Check size={18} color="#10b981" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header section */}
      <header className="todo-header">
        <div className="todo-title">
          <h1>
            FocusList <Sparkles size={20} style={{ display: 'inline-block', verticalAlign: 'middle', color: 'var(--accent-pink)', marginLeft: '4px' }} />
          </h1>
          <p>Organize your day with absolute clarity</p>
        </div>
        
        {/* Progress Stats */}
        <div className="todo-stats">
          <div className="stats-circle" style={{ '--percent': percentComplete }}>
            <span className="stats-text-inner">{percentComplete}%</span>
          </div>
          <div className="stats-info">
            <span className="stats-num">{completedCount}/{totalCount}</span>
            <span className="stats-label">tasks done</span>
          </div>
        </div>
      </header>

      {/* Input Form */}
      <form onSubmit={handleAddTodo} className="todo-form">
        <div className="todo-input-wrapper">
          <input 
            type="text"
            className="todo-input"
            placeholder="Add a new task..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            id="todo-input-field"
            maxLength={100}
          />
          <ListTodo size={20} />
        </div>
        <button type="submit" className="todo-btn-add" id="todo-add-button">
          <Plus size={18} />
          <span>Add</span>
        </button>
      </form>

      {/* Toolbar / Search & Filter */}
      <div className="todo-toolbar">
        <div className="todo-search">
          <input 
            type="text"
            className="todo-search-input"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            id="todo-search-field"
          />
          <Search size={16} />
        </div>

        <div className="todo-filters">
          <button 
            type="button"
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
            id="filter-btn-all"
          >
            All
          </button>
          <button 
            type="button"
            className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
            onClick={() => setFilter('active')}
            id="filter-btn-active"
          >
            Active
          </button>
          <button 
            type="button"
            className={`filter-btn ${filter === 'completed' ? 'active' : ''}`}
            onClick={() => setFilter('completed')}
            id="filter-btn-completed"
          >
            Completed
          </button>
        </div>
      </div>

      {/* Todo List Content */}
      <ul className="todo-list" id="todo-items-list">
        {filteredTodos.length > 0 ? (
          filteredTodos.map((todo) => (
            <li 
              key={todo.id} 
              className={`todo-item animate-scale-in ${todo.completed ? 'completed' : ''}`}
              onClick={() => editingId !== todo.id && handleToggleTodo(todo)}
            >
              <div className="todo-item-left">
                {/* Custom Checkbox */}
                <div 
                  className={`custom-checkbox ${todo.completed ? 'checked' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleTodo(todo);
                  }}
                >
                  <Check size={12} strokeWidth={3} />
                </div>

                <div className="todo-text-wrapper" onClick={(e) => e.stopPropagation()}>
                  {editingId === todo.id ? (
                    <input 
                      ref={editInputRef}
                      type="text"
                      className="edit-input"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onBlur={() => handleSaveEdit(todo.id)}
                      onKeyDown={(e) => handleEditKeyDown(e, todo.id)}
                    />
                  ) : (
                    <span 
                      className="todo-text"
                      onDoubleClick={() => startEditing(todo)}
                    >
                      {todo.title}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="todo-actions" onClick={(e) => e.stopPropagation()}>
                {editingId === todo.id ? (
                  <button 
                    type="button"
                    className="action-btn edit"
                    onClick={() => handleSaveEdit(todo.id)}
                    title="Save Changes"
                  >
                    <Check size={16} />
                  </button>
                ) : (
                  <button 
                    type="button"
                    className="action-btn edit"
                    onClick={() => startEditing(todo)}
                    title="Edit Task"
                  >
                    <Edit2 size={16} />
                  </button>
                )}
                <button 
                  type="button"
                  className="action-btn delete"
                  onClick={() => handleDeleteTodo(todo.id)}
                  title="Delete Task"
                  id={`delete-btn-${todo.id}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))
        ) : (
          <div className="todo-empty">
            <ListTodo size={40} />
            <h3>No tasks found</h3>
            <p>
              {searchQuery ? 'Try clearing your search query' : 'Create some tasks to stay organized today'}
            </p>
          </div>
        )}
      </ul>
    </div>
  );
}

export default App;
