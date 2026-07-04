// UI Elements
const generateBtn = document.getElementById('generateBtn');
const aiPrompt = document.getElementById('aiPrompt');
const aiOutput = document.getElementById('aiOutput');
const outputContainer = document.getElementById('outputContainer');
const saveWorkflowBtn = document.getElementById('saveWorkflowBtn');
const workflowList = document.getElementById('workflowList');
const refreshBtn = document.getElementById('refreshBtn');
const workflowDetails = document.getElementById('workflowDetails');
const workflowTitle = document.getElementById('workflowTitle');

// Tabs
const testTab = document.getElementById('testTab');
const diagramTab = document.getElementById('diagramTab');
const configTab = document.getElementById('configTab');
const timelineTab = document.getElementById('timelineTab');
const timelineBtn = document.getElementById('timelineBtn');

// Test Panel
const testPayload = document.getElementById('testPayload');
const testBtn = document.getElementById('testBtn');
const testOutput = document.getElementById('testOutput');
const responseArea = document.getElementById('responseArea');
const responseStatus = document.getElementById('responseStatus');
const responseTime = document.getElementById('responseTime');
const finalResponseOutput = document.getElementById('finalResponseOutput');
const fileUploadContainer = document.getElementById('fileUploadContainer');
const documentUpload = document.getElementById('documentUpload');
const apiKeyInput = document.getElementById('apiKeyInput');

// State
let currentActiveEndpoint = null;
let currentActiveMethod = null;
let currentActiveConfig = null;
let lastGeneratedConfig = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    if (window.mermaid) {
        mermaid.initialize({ startOnLoad: false, theme: 'dark' });
    }
    loadWorkflows();
    setupTabListeners();
});

function getHeaders() {
    return {
        'Content-Type': 'application/json',
        'x-api-key': apiKeyInput.value.trim()
    };
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function setupTabListeners() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.disabled) return;

            // Deactivate all
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(c => c.classList.remove('active'));

            // Activate selected
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');

            // Re-render mermaid if it's the diagram tab and it needs rendering
            if (targetId === 'diagramTab' && currentActiveConfig) {
                // Short delay to allow display:block to apply before mermaid measures
                setTimeout(() => generateMermaidDiagram(currentActiveConfig), 50);
            }
        });
    });
}

// AI Generator
generateBtn.addEventListener('click', async () => {
    const prompt = aiPrompt.value.trim();
    if (!prompt) {
        showToast('Please enter a prompt first', 'error');
        return;
    }

    const originalText = generateBtn.innerHTML;
    generateBtn.innerHTML = '✨ Generating...';
    generateBtn.disabled = true;
    outputContainer.style.display = 'block';
    aiOutput.textContent = 'Analyzing prompt and generating configuration... (This takes 5-15s)';
    saveWorkflowBtn.style.display = 'none';

    try {
        const res = await fetch('/admin/workflows/generate', {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ prompt })
        });

        const data = await res.json();
        if (data.success && data.data && !data.data.issues) {
            lastGeneratedConfig = data.data;
            aiOutput.textContent = JSON.stringify(lastGeneratedConfig, null, 2);
            saveWorkflowBtn.style.display = 'block';
            showToast('Workflow generated successfully!');
        } else {
            aiOutput.textContent = JSON.stringify(data, null, 2);
            showToast('Generation failed or had issues', 'error');
        }
    } catch (err) {
        aiOutput.textContent = `Error: ${err.message}`;
        showToast('Network error during generation', 'error');
    } finally {
        generateBtn.innerHTML = originalText;
        generateBtn.disabled = false;
    }
});

saveWorkflowBtn.addEventListener('click', async () => {
    if (!lastGeneratedConfig) return;
    saveWorkflowBtn.disabled = true;
    saveWorkflowBtn.textContent = 'Saving...';

    try {
        const res = await fetch('/admin/workflows', {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(lastGeneratedConfig)
        });
        const data = await res.json();
        if (data.success) {
            showToast('Workflow saved successfully!');
            loadWorkflows();
        } else {
            showToast(`Save failed: ${data.error ? data.error.message : 'Unknown'}`, 'error');
        }
    } catch (err) {
        showToast('Network error while saving', 'error');
    }

    setTimeout(() => {
        saveWorkflowBtn.disabled = false;
        saveWorkflowBtn.textContent = 'Save Workflow';
    }, 1500);
});

// Workflows Loader
refreshBtn.addEventListener('click', loadWorkflows);

async function loadWorkflows() {
    workflowList.innerHTML = '<div class="loading-spinner">Loading workflows...</div>';
    workflowDetails.style.display = 'none';

    try {
        const res = await fetch('/admin/workflows', { headers: getHeaders() });
        const data = await res.json();

        if (!data.success) {
            workflowList.innerHTML = `<div class="loading-spinner text-danger">${data.error?.message || 'Error loading'}</div>`;
            return;
        }

        workflowList.innerHTML = '';
        const workflows = data.data;

        if (workflows.length === 0) {
            workflowList.innerHTML = '<div class="loading-spinner">No active workflows found.</div>';
            return;
        }

        workflows.forEach(wf => {
            const item = document.createElement('div');
            item.className = 'workflow-item';
            const methodClass = wf.method.toLowerCase();
            const stepCount = wf.steps ? wf.steps.length : 0;

            item.innerHTML = `
                <div>
                    <div style="margin-bottom: 4px;">
                        <span class="workflow-method ${methodClass}">${wf.method}</span>
                        <span class="workflow-title">${wf.endpoint}</span>
                    </div>
                    <div class="text-muted">${wf.name}</div>
                </div>
                <div class="workflow-meta">
                    <div style="margin-bottom: 4px;">${stepCount} Steps</div>
                    <div>${wf.version || 'v1'}</div>
                </div>
            `;

            item.addEventListener('click', () => selectWorkflow(wf, item));
            workflowList.appendChild(item);
        });
    } catch (err) {
        workflowList.innerHTML = '<div class="loading-spinner text-danger">Failed to connect to server.</div>';
    }
}

function selectWorkflow(wf, element) {
    document.querySelectorAll('.workflow-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');

    workflowDetails.style.display = 'flex';
    workflowTitle.textContent = `${wf.method} ${wf.endpoint}`;

    currentActiveEndpoint = wf.endpoint;
    currentActiveMethod = wf.method;
    currentActiveConfig = wf;

    // Config Tab
    document.getElementById('configOutput').textContent = JSON.stringify(wf, null, 2);

    // File Upload Check
    let requiresUpload = false;
    if (wf.validation) {
        const keys = Object.keys(wf.validation).map(k => k.toLowerCase());
        if (keys.some(k => k.includes('base64') || k.includes('image') || k.includes('document') || k.includes('file') || k.includes('pdf'))) {
            requiresUpload = true;
        }
    }
    fileUploadContainer.style.display = requiresUpload ? 'block' : 'none';

    // Payload Generation
    let payload = {};
    if (wf.validation) {
        Object.keys(wf.validation).forEach(key => {
            const valSchema = wf.validation[key];
            let fakeValue = "test_value";
            const lowerKey = key.toLowerCase();

            if (lowerKey.includes('pan')) fakeValue = "ABCDE1234F";
            else if (lowerKey.includes('aadhaar')) fakeValue = "123456789012";
            else if (lowerKey.includes('gstin')) fakeValue = "22AAAAA0000A1Z5";
            else if (lowerKey.includes('name')) fakeValue = "Jane Doe";
            else if (valSchema.type === 'number') fakeValue = 123;
            else if (valSchema.type === 'boolean') fakeValue = true;

            payload[key] = fakeValue;
        });
    }
    testPayload.value = JSON.stringify(payload, null, 2);

    // Reset States
    responseArea.style.display = 'none';
    testOutput.textContent = '';
    timelineBtn.disabled = true;
    document.getElementById('timelineOutput').innerHTML = '';
    finalResponseOutput.textContent = '';

    // Switch to test tab safely
    document.querySelector('.tab-btn[data-target="testTab"]').click();
}

// File Upload Handler
documentUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
        const base64String = event.target.result.split(',')[1];
        try {
            const currentPayload = JSON.parse(testPayload.value || '{}');
            // Try to find the correct key
            const keys = Object.keys(currentPayload);
            let imgKey = keys.find(k => k.toLowerCase().includes('base64') || k.toLowerCase().includes('image'));
            if (!imgKey) imgKey = 'documentBase64';

            currentPayload[imgKey] = base64String;
            if (!currentPayload.selfieBase64) currentPayload.selfieBase64 = "base64_placeholder";
            testPayload.value = JSON.stringify(currentPayload, null, 2);
            showToast('Document attached successfully!');
        } catch (err) {
            showToast('Invalid JSON in payload window', 'error');
        }
    };
    reader.readAsDataURL(file);
});

// Run Test
testBtn.addEventListener('click', async () => {
    if (!currentActiveEndpoint) return;

    testBtn.disabled = true;
    testBtn.innerHTML = 'Running...';
    responseArea.style.display = 'block';
    testOutput.textContent = 'Executing workflow...';
    timelineBtn.disabled = true;
    document.getElementById('timelineOutput').innerHTML = '';

    const startTime = Date.now();
    try {
        let body;
        try {
            body = JSON.parse(testPayload.value || '{}');
        } catch (e) {
            throw new Error('Invalid JSON payload format');
        }

        const res = await fetch(currentActiveEndpoint, {
            method: currentActiveMethod,
            headers: getHeaders(),
            body: currentActiveMethod !== 'GET' ? JSON.stringify(body) : undefined
        });

        const data = await res.json();
        const duration = Date.now() - startTime;

        testOutput.textContent = JSON.stringify(data, null, 2);
        responseTime.textContent = `${duration}ms`;

        if (res.ok) {
            responseStatus.textContent = '200 OK';
            responseStatus.className = 'status-badge success';
        } else {
            responseStatus.textContent = `${res.status} Error`;
            responseStatus.className = 'status-badge error';
        }

        if (data.requestId) {
            fetchLog(data.requestId, data);
        }
    } catch (err) {
        testOutput.textContent = `Client Error: ${err.message}`;
        responseStatus.textContent = 'Request Failed';
        responseStatus.className = 'status-badge error';
        responseTime.textContent = '-';
    } finally {
        testBtn.disabled = false;
        testBtn.innerHTML = '▶ Run Test';
    }
});

async function fetchLog(requestId, finalResponse) {
    try {
        const res = await fetch(`/admin/logs/${requestId}`, { headers: getHeaders() });
        const logData = await res.json();
        if (logData.success) {
            timelineBtn.disabled = false;
            renderTimeline(logData.data.steps, finalResponse);
        }
    } catch (e) {
        console.error("Could not fetch execution log", e);
    }
}

// Mermaid Diagram Generation
function generateMermaidDiagram(wf) {
    let diagram = 'graph TD\n';
    diagram += 'Client["🖥️ Client Request"] --> Validation["🔍 Request Validation"]\n';
    diagram += 'Validation --> Mapping["🔀 Field Mapping"]\n';

    let lastNode = 'Mapping';

    if (wf.steps && wf.steps.length > 0) {
        wf.steps.forEach((step, idx) => {
            const nodeId = `Step${idx}`;

            if (step.type === 'CONDITION') {
                diagram += `${lastNode} --> ${nodeId}{"🤔 Condition: ${step.name}"}\n`;
                diagram += `${nodeId} -->|True| ${nodeId}_Then["✔️ Execute Branch"]\n`;
                if (step.else) {
                    diagram += `${nodeId} -->|False| ${nodeId}_Else["❌ Execute Else"]\n`;
                    lastNode = `${nodeId}_Then`;
                } else {
                    lastNode = `${nodeId}_Then`;
                }
            } else if (step.type === 'API_CALL') {
                diagram += `${lastNode} --> ${nodeId}["🌐 ${step.name} (API: ${step.vendor})"]\n`;
                lastNode = nodeId;
            } else if (step.type === 'MERGE') {
                diagram += `${lastNode} --> ${nodeId}["🔗 Merge: ${step.name}"]\n`;
                lastNode = nodeId;
            } else if (step.type === 'TRANSFORM') {
                diagram += `${lastNode} --> ${nodeId}["🔄 Transform: ${step.name}"]\n`;
                lastNode = nodeId;
            } else {
                diagram += `${lastNode} --> ${nodeId}["⚙️ ${step.name} (${step.type})"]\n`;
                lastNode = nodeId;
            }
        });
    }

    diagram += `${lastNode} --> FinalTransform["🔄 Response Transformation"]\n`;
    diagram += `FinalTransform --> Return["📤 Standardized Response"]\n`;

    const output = document.getElementById('workflowDiagramOutput');
    if (window.mermaid) {
        output.innerHTML = '';
        const uid = 'mermaid_' + Date.now();
        output.innerHTML = `<div class="mermaid" id="${uid}">${diagram}</div>`;
        mermaid.init(undefined, document.getElementById(uid));
    }
}

function renderTimeline(steps, finalResponse) {
    const timelineOutput = document.getElementById('timelineOutput');
    timelineOutput.innerHTML = '';

    const createCard = (title, meta, statusClass, content) => {
        const div = document.createElement('div');
        div.className = `timeline-step ${statusClass}`;
        let html = `<div class="flex-between"><h4>${title}</h4><span class="text-muted">${meta}</span></div>`;
        if (content) html += `<pre style="margin-top: 10px; background: rgba(0,0,0,0.2); padding: 10px; font-size: 0.75rem;">${content}</pre>`;
        div.innerHTML = html;
        timelineOutput.appendChild(div);
    };

    createCard('✓ Request Validation', '2ms', 'success');
    createCard('✓ Field Mapping', '1ms', 'success');

    steps.forEach((step, idx) => {
        let title = `Step ${idx + 1}: ${step.stepName}`;
        let meta = `${step.durationMs}ms`;

        let statusClass = step.status === 'SUCCESS' ? 'success' :
            (step.status === 'PARTIAL' ? 'partial' : 'failed');

        if (step.type === 'API_CALL' || (currentActiveConfig && currentActiveConfig.steps[idx] && currentActiveConfig.steps[idx].type === 'API_CALL')) {
            title = `🌐 Vendor API: ${step.stepName}`;
        }

        if (step.error) {
            title += ` ❌ Error`;
            createCard(title, meta, statusClass, step.error);
        } else {
            title += ` ✓ ${step.status}`;
            createCard(title, meta, statusClass);
        }
    });

    createCard('✓ Response Transformation', '1ms', 'success');

    finalResponseOutput.textContent = JSON.stringify(finalResponse, null, 2);
}
