const categoryForm = document.querySelector('#category-form');
const categoryNameInput = document.querySelector('#category-name');
const categorySubmitButton = document.querySelector('#category-submit');
const categoryListElement = document.querySelector('#category-list');

const taskForm = document.querySelector('#task-form');
const taskFormTitle = document.querySelector('#task-form-title');
const titleInput = document.querySelector('#task-title');
const descriptionInput = document.querySelector('#task-description');
const taskCategorySelect = document.querySelector('#task-category');
const submitButton = document.querySelector('#task-submit');
const cancelButton = document.querySelector('#task-cancel');

const filterCategorySelect = document.querySelector('#filter-category');
const filterStatusSelect = document.querySelector('#filter-status');
const clearFiltersButton = document.querySelector('#clear-filters');

const taskListElement = document.querySelector('#task-list');
const statusElement = document.querySelector('#status-message');

let restBase = '';
let apiKey = '';
let categories = [];
let tasks = [];
let editingTaskId = null;

function setStatus(message, isError = false) {
  statusElement.textContent = message;
  statusElement.classList.toggle('error', isError);
}

async function readResponse(response) {
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.message || data?.hint || `Request failed (HTTP ${response.status})`);
  }

  return data;
}

async function apiRequest(path, options = {}) {
  const headers = {
    apikey: apiKey,
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (!apiKey.startsWith('sb_publishable_')) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const response = await fetch(`${restBase}${path}`, {
    ...options,
    headers,
  });

  return readResponse(response);
}

function actionButton(label, className, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.className = className;
  button.addEventListener('click', onClick);
  return button;
}

function renderCategories() {
  categoryListElement.replaceChildren();

  const previousTaskCategory = taskCategorySelect.value;
  const previousFilterCategory = filterCategorySelect.value || 'all';

  taskCategorySelect.replaceChildren();
  filterCategorySelect.replaceChildren();

  filterCategorySelect.add(new Option('All categories', 'all'));

  if (!categories.length) {
    const empty = document.createElement('li');
    empty.className = 'category-pill';
    empty.textContent = 'No categories yet';
    categoryListElement.append(empty);
    taskCategorySelect.add(new Option('Create a category first', ''));
    taskCategorySelect.disabled = true;
    submitButton.disabled = true;
    return;
  }

  taskCategorySelect.disabled = false;
  submitButton.disabled = false;

  for (const category of categories) {
    const pill = document.createElement('li');
    pill.className = 'category-pill';
    const idLabel = document.createElement('small');
    idLabel.textContent = `#${category.id}`;
    pill.append(document.createTextNode(`${category.name} `), idLabel);
    categoryListElement.append(pill);

    taskCategorySelect.add(new Option(category.name, String(category.id)));
    filterCategorySelect.add(new Option(category.name, String(category.id)));
  }

  if (previousTaskCategory && categories.some((c) => String(c.id) === previousTaskCategory)) {
    taskCategorySelect.value = previousTaskCategory;
  }

  if (previousFilterCategory === 'all' || categories.some((c) => String(c.id) === previousFilterCategory)) {
    filterCategorySelect.value = previousFilterCategory;
  } else {
    filterCategorySelect.value = 'all';
  }
}

function renderTasks() {
  taskListElement.replaceChildren();

  if (!tasks.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No tasks match the current view.';
    taskListElement.append(empty);
    return;
  }

  for (const task of tasks) {
    const item = document.createElement('li');
    item.className = `task-item${task.completed ? ' completed' : ''}`;
    item.dataset.id = task.id;

    const toggle = actionButton(task.completed ? '✓' : '○', 'toggle', () => {
      patchTask(task.id, { completed: !task.completed });
    });
    toggle.setAttribute(
      'aria-label',
      task.completed ? `Mark ${task.title} as incomplete` : `Mark ${task.title} as completed`
    );

    const body = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = task.title;

    const description = document.createElement('p');
    description.textContent = task.description || 'No description';

    const meta = document.createElement('div');
    meta.className = 'task-meta';

    const categoryBadge = document.createElement('span');
    categoryBadge.className = 'badge badge-category';
    categoryBadge.textContent = task.categories?.name || 'Uncategorized';

    const statusBadge = document.createElement('span');
    statusBadge.className = 'badge badge-status';
    statusBadge.textContent = task.completed ? 'Completed' : 'Incomplete';

    meta.append(categoryBadge, statusBadge);
    body.append(heading, description, meta);

    const actions = document.createElement('div');
    actions.className = 'task-actions';
    actions.append(
      actionButton('Edit', 'edit-task', () => startEditing(task)),
      actionButton('Delete', 'danger delete-task', () => removeTask(task))
    );

    item.append(toggle, body, actions);
    taskListElement.append(item);
  }
}

async function loadCategories() {
  categories = await apiRequest('/categories?select=*&order=id.asc');
  renderCategories();
}

function buildTasksPath() {
  const params = ['select=*,categories(name)', 'order=completed.asc,id.asc'];
  const selectedCategory = filterCategorySelect.value;
  const selectedStatus = filterStatusSelect.value;

  if (selectedCategory && selectedCategory !== 'all') {
    params.push(`category_id=eq.${encodeURIComponent(selectedCategory)}`);
  }

  if (selectedStatus === 'true' || selectedStatus === 'false') {
    params.push(`completed=eq.${selectedStatus}`);
  }

  return `/tasks?${params.join('&')}`;
}

async function loadTasks() {
  setStatus('Loading tasks…');
  try {
    tasks = await apiRequest(buildTasksPath());
    renderTasks();
    setStatus(`${tasks.length} task${tasks.length === 1 ? '' : 's'} loaded.`);
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function handleCategorySubmit(event) {
  event.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) {
    setStatus('Category name is required.', true);
    return;
  }

  categorySubmitButton.disabled = true;
  try {
    await apiRequest('/categories', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ name }),
    });
    categoryForm.reset();
    await loadCategories();
    setStatus(`Category “${name}” created.`);
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    categorySubmitButton.disabled = false;
  }
}

function resetTaskForm() {
  editingTaskId = null;
  taskForm.reset();
  if (categories.length) {
    taskCategorySelect.value = String(categories[0].id);
  }
  taskFormTitle.textContent = 'Add a task';
  submitButton.textContent = 'Add task';
  cancelButton.hidden = true;
}

function startEditing(task) {
  editingTaskId = task.id;
  titleInput.value = task.title;
  descriptionInput.value = task.description || '';
  if (task.category_id !== null && task.category_id !== undefined) {
    taskCategorySelect.value = String(task.category_id);
  }
  taskFormTitle.textContent = `Edit task #${task.id}`;
  submitButton.textContent = 'Save changes';
  cancelButton.hidden = false;
  titleInput.focus();
  setStatus(`Editing “${task.title}”.`);
}

async function handleTaskSubmit(event) {
  event.preventDefault();
  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim() || null;
  const categoryIdValue = taskCategorySelect.value;

  if (!title) {
    setStatus('Task title is required.', true);
    return;
  }
  if (!categoryIdValue) {
    setStatus('Please select a category.', true);
    return;
  }

  submitButton.disabled = true;
  try {
    const payload = {
      title,
      description,
      category_id: Number(categoryIdValue),
    };

    if (editingTaskId === null) {
      payload.completed = false;
      await apiRequest('/tasks', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(payload),
      });
    } else {
      await apiRequest(`/tasks?id=eq.${encodeURIComponent(editingTaskId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(payload),
      });
    }

    const wasEditing = editingTaskId !== null;
    resetTaskForm();
    await loadTasks();
    setStatus(wasEditing ? 'Task updated.' : 'Task created.');
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    submitButton.disabled = false;
  }
}

async function patchTask(id, changes) {
  setStatus('Updating task…');
  try {
    await apiRequest(`/tasks?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(changes),
    });
    await loadTasks();
    setStatus('Task updated.');
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function removeTask(task) {
  if (!window.confirm(`Delete “${task.title}”?`)) {
    return;
  }
  setStatus('Deleting task…');
  try {
    await apiRequest(`/tasks?id=eq.${encodeURIComponent(task.id)}`, {
      method: 'DELETE',
    });
    if (editingTaskId === task.id) {
      resetTaskForm();
    }
    await loadTasks();
    setStatus('Task deleted.');
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function initialise() {
  try {
    const response = await fetch('config.json', { cache: 'no-store' });
    const config = await readResponse(response);
    restBase = `${config.supabaseUrl.replace(/\/+$/, '')}/rest/v1`;
    apiKey = config.supabasePublishableKey;

    if (!config.supabaseUrl || !apiKey || config.supabaseUrl.includes('YOUR_PROJECT_REF')) {
      throw new Error('Supabase configuration in config.json is missing or still has placeholder values.');
    }

    categoryForm.addEventListener('submit', handleCategorySubmit);
    taskForm.addEventListener('submit', handleTaskSubmit);
    cancelButton.addEventListener('click', () => {
      resetTaskForm();
      setStatus('Edit cancelled.');
    });
    filterCategorySelect.addEventListener('change', loadTasks);
    filterStatusSelect.addEventListener('change', loadTasks);
    clearFiltersButton.addEventListener('click', () => {
      filterCategorySelect.value = 'all';
      filterStatusSelect.value = 'all';
      loadTasks();
    });

    await loadCategories();
    await loadTasks();
  } catch (error) {
    categorySubmitButton.disabled = true;
    submitButton.disabled = true;
    setStatus(error.message, true);
  }
}

initialise();
