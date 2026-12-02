export const toastState = $state({
    message: '',
    type: 'success', // 'success', 'error', 'info'
    visible: false
});
let timeoutId = null;
export function showToast(message, type = 'success') {
    toastState.message = message;
    toastState.type = type;
    toastState.visible = true;
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
        toastState.visible = false;
    }, 3000);
}
