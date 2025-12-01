let configData = null;
let editingMarkerIndex = null;

// DOM Elements
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const downloadBtn = document.getElementById('downloadBtn');
const addMarkerBtn = document.getElementById('addMarkerBtn');
const configEditor = document.getElementById('configEditor');
const markersTableBody = document.getElementById('markersTableBody');
const jsonPreview = document.getElementById('jsonPreview');
const markerModal = document.getElementById('markerModal');
const markerForm = document.getElementById('markerForm');
const modalTitle = document.getElementById('modalTitle');
const closeModal = document.querySelector('.close');
const cancelBtn = document.getElementById('cancelBtn');

// Event Listeners
uploadBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', handleFileUpload);
downloadBtn.addEventListener('click', handleDownload);
addMarkerBtn.addEventListener('click', () => openMarkerModal(null));
closeModal.addEventListener('click', closeMarkerModal);
cancelBtn.addEventListener('click', closeMarkerModal);
markerForm.addEventListener('submit', handleMarkerSubmit);
window.addEventListener('click', (e) => {
    if (e.target === markerModal) {
        closeMarkerModal();
    }
});

// Config field definitions
const configFields = [
    { key: 'm_Version', type: 'number' },
    { key: 'EnableMap', type: 'toggle' },
    { key: 'UseMapOnMapItem', type: 'toggle' },
    { key: 'ShowPlayerPosition', type: 'toggle' },
    { key: 'ShowMapStats', type: 'toggle' },
    { key: 'NeedPenItemForCreateMarker', type: 'toggle' },
    { key: 'NeedGPSItemForCreateMarker', type: 'toggle' },
    { key: 'CanCreateMarker', type: 'toggle' },
    { key: 'CanCreate3DMarker', type: 'toggle' },
    { key: 'CanOpenMapWithKeyBinding', type: 'toggle' },
    { key: 'ShowDistanceOnPersonalMarkers', type: 'toggle' },
    { key: 'EnableHUDGPS', type: 'toggle' },
    { key: 'NeedGPSItemForKeyBinding', type: 'toggle' },
    { key: 'NeedMapItemForKeyBinding', type: 'toggle' },
    { key: 'EnableServerMarkers', type: 'toggle' },
    { key: 'ShowNameOnServerMarkers', type: 'toggle' },
    { key: 'ShowDistanceOnServerMarkers', type: 'toggle' },
    { key: 'EnableHUDCompass', type: 'toggle' },
    { key: 'NeedCompassItemForHUDCompass', type: 'toggle' },
    { key: 'NeedGPSItemForHUDCompass', type: 'toggle' },
    { key: 'CompassColor', type: 'number' },
    { key: 'CreateDeathMarker', type: 'toggle' },
    { key: 'PlayerLocationNotifier', type: 'toggle' },
    { key: 'CompassBadgesColor', type: 'number' }
];

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            configData = JSON.parse(e.target.result);
            renderConfigEditor();
            renderMarkersTable();
            updateJsonPreview();
            downloadBtn.disabled = false;
            addMarkerBtn.disabled = false;
        } catch (error) {
            alert('Error parsing JSON file: ' + error.message);
        }
    };
    reader.readAsText(file);
}

function renderConfigEditor() {
    configEditor.innerHTML = '';
    
    configFields.forEach(field => {
        const value = configData[field.key];
        const item = document.createElement('div');
        item.className = 'config-item';
        
        const label = document.createElement('label');
        label.textContent = field.key;
        item.appendChild(label);
        
        if (field.type === 'toggle') {
            const toggleContainer = document.createElement('div');
            toggleContainer.className = 'toggle-switch';
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = value === 1;
            checkbox.id = `config_${field.key}`;
            
            const slider = document.createElement('span');
            slider.className = 'slider';
            
            checkbox.addEventListener('change', () => {
                configData[field.key] = checkbox.checked ? 1 : 0;
                updateJsonPreview();
            });
            
            toggleContainer.appendChild(checkbox);
            toggleContainer.appendChild(slider);
            item.appendChild(toggleContainer);
        } else {
            const input = document.createElement('input');
            input.type = field.type;
            input.id = `config_${field.key}`;
            input.value = value !== undefined ? value : '';
            
            input.addEventListener('input', () => {
                const numValue = parseFloat(input.value);
                if (!isNaN(numValue)) {
                    configData[field.key] = numValue;
                } else {
                    configData[field.key] = input.value;
                }
                updateJsonPreview();
            });
            
            item.appendChild(input);
        }
        
        configEditor.appendChild(item);
    });
}

function renderMarkersTable() {
    if (!configData.ServerMarkers || configData.ServerMarkers.length === 0) {
        markersTableBody.innerHTML = '<tr><td colspan="10" class="empty-message">No markers found</td></tr>';
        return;
    }
    
    markersTableBody.innerHTML = '';
    
    configData.ServerMarkers.forEach((marker, index) => {
        const row = document.createElement('tr');
        
        const pos = marker.m_Position || [0, 0, 0];
        const positionStr = `${pos[0].toFixed(2)}, ${pos[1].toFixed(2)}, ${pos[2].toFixed(2)}`;
        
        row.innerHTML = `
            <td>${escapeHtml(marker.m_UID || '')}</td>
            <td>${escapeHtml(marker.m_Text || '')}</td>
            <td>${escapeHtml(marker.m_IconName || '')}</td>
            <td>${marker.m_Color || 0}</td>
            <td>${positionStr}</td>
            <td>${marker.m_Visibility || 0}</td>
            <td>${marker.m_Is3D === 1 ? 'Yes' : 'No'}</td>
            <td>${marker.m_Locked === 1 ? 'Yes' : 'No'}</td>
            <td>${marker.m_Persist === 1 ? 'Yes' : 'No'}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-primary" onclick="editMarker(${index})">Edit</button>
                    <button class="btn btn-danger" onclick="deleteMarker(${index})">Delete</button>
                </div>
            </td>
        `;
        
        markersTableBody.appendChild(row);
    });
}

function editMarker(index) {
    editingMarkerIndex = index;
    const marker = configData.ServerMarkers[index];
    openMarkerModal(marker);
}

function deleteMarker(index) {
    if (confirm('Are you sure you want to delete this marker?')) {
        configData.ServerMarkers.splice(index, 1);
        renderMarkersTable();
        updateJsonPreview();
    }
}

function openMarkerModal(marker) {
    if (marker) {
        modalTitle.textContent = 'Edit Marker';
        document.getElementById('m_UID').value = marker.m_UID || '';
        document.getElementById('m_Text').value = marker.m_Text || '';
        document.getElementById('m_IconName').value = marker.m_IconName || '';
        document.getElementById('m_Color').value = marker.m_Color || 0;
        const pos = marker.m_Position || [0, 0, 0];
        document.getElementById('m_PositionX').value = pos[0];
        document.getElementById('m_PositionY').value = pos[1];
        document.getElementById('m_PositionZ').value = pos[2];
        document.getElementById('m_Visibility').value = marker.m_Visibility || 0;
        document.getElementById('m_Is3D').checked = marker.m_Is3D === 1;
        document.getElementById('m_Locked').checked = marker.m_Locked === 1;
        document.getElementById('m_Persist').checked = marker.m_Persist === 1;
    } else {
        modalTitle.textContent = 'Add New Marker';
        markerForm.reset();
        document.getElementById('m_Color').value = -1;
        document.getElementById('m_Visibility').value = 6;
        document.getElementById('m_PositionX').value = 0;
        document.getElementById('m_PositionY').value = 0;
        document.getElementById('m_PositionZ').value = 0;
    }
    markerModal.style.display = 'block';
}

function closeMarkerModal() {
    markerModal.style.display = 'none';
    editingMarkerIndex = null;
    markerForm.reset();
}

function handleMarkerSubmit(event) {
    event.preventDefault();
    
    const marker = {
        m_UID: document.getElementById('m_UID').value,
        m_Text: document.getElementById('m_Text').value,
        m_IconName: document.getElementById('m_IconName').value,
        m_Color: parseInt(document.getElementById('m_Color').value) || 0,
        m_Position: [
            parseFloat(document.getElementById('m_PositionX').value) || 0,
            parseFloat(document.getElementById('m_PositionY').value) || 0,
            parseFloat(document.getElementById('m_PositionZ').value) || 0
        ],
        m_Visibility: parseInt(document.getElementById('m_Visibility').value) || 0,
        m_Is3D: document.getElementById('m_Is3D').checked ? 1 : 0,
        m_Locked: document.getElementById('m_Locked').checked ? 1 : 0,
        m_Persist: document.getElementById('m_Persist').checked ? 1 : 0
    };
    
    if (!configData.ServerMarkers) {
        configData.ServerMarkers = [];
    }
    
    if (editingMarkerIndex !== null) {
        configData.ServerMarkers[editingMarkerIndex] = marker;
    } else {
        configData.ServerMarkers.push(marker);
    }
    
    renderMarkersTable();
    updateJsonPreview();
    closeMarkerModal();
}

function updateJsonPreview() {
    if (!configData) {
        jsonPreview.querySelector('code').textContent = 'Upload a JSON file to see preview';
        return;
    }
    
    const formatted = JSON.stringify(configData, null, 2);
    jsonPreview.querySelector('code').textContent = formatted;
}

function handleDownload() {
    if (!configData) return;
    
    const jsonString = JSON.stringify(configData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'map_config.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Make functions available globally for onclick handlers
window.editMarker = editMarker;
window.deleteMarker = deleteMarker;

