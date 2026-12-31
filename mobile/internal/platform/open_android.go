//go:build android

package platform

/*
#include <jni.h>
#include <stdlib.h>
#include <string.h>

static int open_android_url(JavaVM *vm, jobject ctx, const char *url_str) {
	JNIEnv *env = NULL;
	int attached = 0;
	if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) {
		if ((*vm)->AttachCurrentThread(vm, &env, NULL) != JNI_OK) {
			return -1;
		}
		attached = 1;
	}

	jclass uri_cls = (*env)->FindClass(env, "android/net/Uri");
	jmethodID parse_mid = (*env)->GetStaticMethodID(env, uri_cls, "parse", "(Ljava/lang/String;)Landroid/net/Uri;");
	jstring jurl = (*env)->NewStringUTF(env, url_str);
	jobject uri = (*env)->CallStaticObjectMethod(env, uri_cls, parse_mid, jurl);

	jclass intent_cls = (*env)->FindClass(env, "android/content/Intent");
	jmethodID intent_init = (*env)->GetMethodID(env, intent_cls, "<init>", "(Ljava/lang/String;Landroid/net/Uri;)V");
	jstring action = (*env)->NewStringUTF(env, "android.intent.action.VIEW");
	jobject intent = (*env)->NewObject(env, intent_cls, intent_init, action, uri);

	jmethodID add_flags = (*env)->GetMethodID(env, intent_cls, "addFlags", "(I)Landroid/content/Intent;");
	(*env)->CallObjectMethod(env, intent, add_flags, (jint)0x10000000); // FLAG_ACTIVITY_NEW_TASK

	jclass ctx_cls = (*env)->GetObjectClass(env, ctx);
	jmethodID start_act = (*env)->GetMethodID(env, ctx_cls, "startActivity", "(Landroid/content/Intent;)V");
	(*env)->CallVoidMethod(env, ctx, start_act, intent);

	int err = 0;
	if ((*env)->ExceptionCheck(env)) {
		(*env)->ExceptionClear(env);
		err = -2;
	}

	(*env)->DeleteLocalRef(env, jurl);
	(*env)->DeleteLocalRef(env, uri);
	(*env)->DeleteLocalRef(env, uri_cls);
	(*env)->DeleteLocalRef(env, action);
	(*env)->DeleteLocalRef(env, intent);
	(*env)->DeleteLocalRef(env, intent_cls);
	(*env)->DeleteLocalRef(env, ctx_cls);

	if (attached) {
		(*vm)->DetachCurrentThread(vm);
	}
	return err;
}

static char *call_java_static_ctx_ret_str(
	JavaVM *vm,
	jobject ctx,
	const char *class_name,
	const char *method_name) {
	JNIEnv *env = NULL;
	int attached = 0;
	if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) {
		if ((*vm)->AttachCurrentThread(vm, &env, NULL) != JNI_OK) {
			return NULL;
		}
		attached = 1;
	}

	jclass ctx_cls = (*env)->GetObjectClass(env, ctx);
	jmethodID get_cl = (*env)->GetMethodID(env, ctx_cls, "getClassLoader", "()Ljava/lang/ClassLoader;");
	jobject cl = (*env)->CallObjectMethod(env, ctx, get_cl);

	jclass cl_cls = (*env)->FindClass(env, "java/lang/ClassLoader");
	jmethodID load_cls = (*env)->GetMethodID(env, cl_cls, "loadClass", "(Ljava/lang/String;)Ljava/lang/Class;");
	jstring jcls_name = (*env)->NewStringUTF(env, class_name);
	jclass target_cls = (jclass)(*env)->CallObjectMethod(env, cl, load_cls, jcls_name);

	char *out = NULL;
	if ((*env)->ExceptionCheck(env) || target_cls == NULL) {
		(*env)->ExceptionClear(env);
	} else {
		jmethodID mid = (*env)->GetStaticMethodID(env, target_cls, method_name, "(Landroid/content/Context;)Ljava/lang/String;");
		if (mid != NULL) {
			jstring jres = (jstring)(*env)->CallStaticObjectMethod(env, target_cls, mid, ctx);
			if ((*env)->ExceptionCheck(env)) {
				(*env)->ExceptionClear(env);
			} else if (jres != NULL) {
				const char *utf = (*env)->GetStringUTFChars(env, jres, NULL);
				if (utf != NULL) {
					out = strdup(utf);
					(*env)->ReleaseStringUTFChars(env, jres, utf);
				}
				(*env)->DeleteLocalRef(env, jres);
			}
		} else {
			(*env)->ExceptionClear(env);
		}
		(*env)->DeleteLocalRef(env, target_cls);
	}

	(*env)->DeleteLocalRef(env, jcls_name);
	(*env)->DeleteLocalRef(env, cl_cls);
	(*env)->DeleteLocalRef(env, cl);
	(*env)->DeleteLocalRef(env, ctx_cls);

	if (attached) {
		(*vm)->DetachCurrentThread(vm);
	}
	return out;
}

static int call_java_static_ctx_str(
	JavaVM *vm,
	jobject ctx,
	const char *class_name,
	const char *method_name,
	const char *arg_str) {
	JNIEnv *env = NULL;
	int attached = 0;
	if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) {
		if ((*vm)->AttachCurrentThread(vm, &env, NULL) != JNI_OK) {
			return -1;
		}
		attached = 1;
	}

	jclass ctx_cls = (*env)->GetObjectClass(env, ctx);
	jmethodID get_cl = (*env)->GetMethodID(env, ctx_cls, "getClassLoader", "()Ljava/lang/ClassLoader;");
	jobject cl = (*env)->CallObjectMethod(env, ctx, get_cl);

	jclass cl_cls = (*env)->FindClass(env, "java/lang/ClassLoader");
	jmethodID load_cls = (*env)->GetMethodID(env, cl_cls, "loadClass", "(Ljava/lang/String;)Ljava/lang/Class;");
	jstring jcls_name = (*env)->NewStringUTF(env, class_name);
	jclass target_cls = (jclass)(*env)->CallObjectMethod(env, cl, load_cls, jcls_name);

	int err = 0;
	if ((*env)->ExceptionCheck(env) || target_cls == NULL) {
		(*env)->ExceptionClear(env);
		err = -2;
	} else {
		jmethodID mid = (*env)->GetStaticMethodID(env, target_cls, method_name, "(Landroid/content/Context;Ljava/lang/String;)V");
		jstring jarg = (*env)->NewStringUTF(env, arg_str);
		(*env)->CallStaticVoidMethod(env, target_cls, mid, ctx, jarg);
		if ((*env)->ExceptionCheck(env)) {
			(*env)->ExceptionClear(env);
			err = -3;
		}
		(*env)->DeleteLocalRef(env, jarg);
		(*env)->DeleteLocalRef(env, target_cls);
	}

	(*env)->DeleteLocalRef(env, jcls_name);
	(*env)->DeleteLocalRef(env, cl_cls);
	(*env)->DeleteLocalRef(env, cl);
	(*env)->DeleteLocalRef(env, ctx_cls);

	if (attached) {
		(*vm)->DetachCurrentThread(vm);
	}
	return err;
}

static char *call_java_static_ctx_ret_str(
	JavaVM *vm,
	jobject ctx,
	const char *class_name,
	const char *method_name) {
	JNIEnv *env = NULL;
	int attached = 0;
	if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) {
		if ((*vm)->AttachCurrentThread(vm, &env, NULL) != JNI_OK) {
			return NULL;
		}
		attached = 1;
	}

	jclass ctx_cls = (*env)->GetObjectClass(env, ctx);
	jmethodID get_cl = (*env)->GetMethodID(env, ctx_cls, "getClassLoader", "()Ljava/lang/ClassLoader;");
	jobject cl = (*env)->CallObjectMethod(env, ctx, get_cl);

	jclass cl_cls = (*env)->FindClass(env, "java/lang/ClassLoader");
	jmethodID load_cls = (*env)->GetMethodID(env, cl_cls, "loadClass", "(Ljava/lang/String;)Ljava/lang/Class;");
	jstring jcls_name = (*env)->NewStringUTF(env, class_name);
	jclass target_cls = (jclass)(*env)->CallObjectMethod(env, cl, load_cls, jcls_name);

	char *out = NULL;
	if ((*env)->ExceptionCheck(env) || target_cls == NULL) {
		(*env)->ExceptionClear(env);
	} else {
		jmethodID mid = (*env)->GetStaticMethodID(env, target_cls, method_name, "(Landroid/content/Context;)Ljava/lang/String;");
		if (mid != NULL) {
			jstring jres = (jstring)(*env)->CallStaticObjectMethod(env, target_cls, mid, ctx);
			if ((*env)->ExceptionCheck(env)) {
				(*env)->ExceptionClear(env);
			} else if (jres != NULL) {
				const char *utf = (*env)->GetStringUTFChars(env, jres, NULL);
				if (utf != NULL) {
					out = strdup(utf);
					(*env)->ReleaseStringUTFChars(env, jres, utf);
				}
				(*env)->DeleteLocalRef(env, jres);
			}
		} else {
			(*env)->ExceptionClear(env);
		}
		(*env)->DeleteLocalRef(env, target_cls);
	}

	(*env)->DeleteLocalRef(env, jcls_name);
	(*env)->DeleteLocalRef(env, cl_cls);
	(*env)->DeleteLocalRef(env, cl);
	(*env)->DeleteLocalRef(env, ctx_cls);

	if (attached) {
		(*vm)->DetachCurrentThread(vm);
	}
	return out;
}

static int apply_system_bars(
	JavaVM *vm,
	jobject ctx,
	jobject view,
	jint status_argb,
	jint nav_argb,
	jboolean light_status,
	jboolean light_nav) {
	if (view == NULL) {
		return -1;
	}
	JNIEnv *env = NULL;
	int attached = 0;
	if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) {
		if ((*vm)->AttachCurrentThread(vm, &env, NULL) != JNI_OK) {
			return -1;
		}
		attached = 1;
	}

	jclass ctx_cls = (*env)->GetObjectClass(env, ctx);
	jmethodID get_cl = (*env)->GetMethodID(env, ctx_cls, "getClassLoader", "()Ljava/lang/ClassLoader;");
	jobject cl = (*env)->CallObjectMethod(env, ctx, get_cl);

	jclass cl_cls = (*env)->FindClass(env, "java/lang/ClassLoader");
	jmethodID load_cls = (*env)->GetMethodID(env, cl_cls, "loadClass", "(Ljava/lang/String;)Ljava/lang/Class;");
	jstring jcls_name = (*env)->NewStringUTF(env, "com.campushive.app.SystemBars");
	jclass bars_cls = (jclass)(*env)->CallObjectMethod(env, cl, load_cls, jcls_name);

	int err = 0;
	if ((*env)->ExceptionCheck(env) || bars_cls == NULL) {
		(*env)->ExceptionClear(env);
		err = -2;
	} else {
		jmethodID apply_mid = (*env)->GetStaticMethodID(env, bars_cls, "apply", "(Landroid/view/View;IIZZ)V");
		if (apply_mid == NULL) {
			(*env)->ExceptionClear(env);
			err = -3;
		} else {
			(*env)->CallStaticVoidMethod(env, bars_cls, apply_mid, view, status_argb, nav_argb, light_status, light_nav);
			if ((*env)->ExceptionCheck(env)) {
				(*env)->ExceptionClear(env);
				err = -4;
			}
		}
		(*env)->DeleteLocalRef(env, bars_cls);
	}

	(*env)->DeleteLocalRef(env, jcls_name);
	(*env)->DeleteLocalRef(env, cl_cls);
	(*env)->DeleteLocalRef(env, cl);
	(*env)->DeleteLocalRef(env, ctx_cls);

	if (attached) {
		(*vm)->DetachCurrentThread(vm);
	}
	return err;
}

static char *call_java_static_ctx_ret_str(
	JavaVM *vm,
	jobject ctx,
	const char *class_name,
	const char *method_name) {
	JNIEnv *env = NULL;
	int attached = 0;
	if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) {
		if ((*vm)->AttachCurrentThread(vm, &env, NULL) != JNI_OK) {
			return NULL;
		}
		attached = 1;
	}

	jclass ctx_cls = (*env)->GetObjectClass(env, ctx);
	jmethodID get_cl = (*env)->GetMethodID(env, ctx_cls, "getClassLoader", "()Ljava/lang/ClassLoader;");
	jobject cl = (*env)->CallObjectMethod(env, ctx, get_cl);

	jclass cl_cls = (*env)->FindClass(env, "java/lang/ClassLoader");
	jmethodID load_cls = (*env)->GetMethodID(env, cl_cls, "loadClass", "(Ljava/lang/String;)Ljava/lang/Class;");
	jstring jcls_name = (*env)->NewStringUTF(env, class_name);
	jclass target_cls = (jclass)(*env)->CallObjectMethod(env, cl, load_cls, jcls_name);

	char *out = NULL;
	if ((*env)->ExceptionCheck(env) || target_cls == NULL) {
		(*env)->ExceptionClear(env);
	} else {
		jmethodID mid = (*env)->GetStaticMethodID(env, target_cls, method_name, "(Landroid/content/Context;)Ljava/lang/String;");
		if (mid != NULL) {
			jstring jres = (jstring)(*env)->CallStaticObjectMethod(env, target_cls, mid, ctx);
			if ((*env)->ExceptionCheck(env)) {
				(*env)->ExceptionClear(env);
			} else if (jres != NULL) {
				const char *utf = (*env)->GetStringUTFChars(env, jres, NULL);
				if (utf != NULL) {
					out = strdup(utf);
					(*env)->ReleaseStringUTFChars(env, jres, utf);
				}
				(*env)->DeleteLocalRef(env, jres);
			}
		} else {
			(*env)->ExceptionClear(env);
		}
		(*env)->DeleteLocalRef(env, target_cls);
	}

	(*env)->DeleteLocalRef(env, jcls_name);
	(*env)->DeleteLocalRef(env, cl_cls);
	(*env)->DeleteLocalRef(env, cl);
	(*env)->DeleteLocalRef(env, ctx_cls);

	if (attached) {
		(*vm)->DetachCurrentThread(vm);
	}
	return out;
}

static int webview_show(
	JavaVM *vm,
	jobject ctx,
	jobject view,
	const char *url_str,
	jint left,
	jint top,
	jint right,
	jint bottom) {
	if (view == NULL) return -1;
	JNIEnv *env = NULL;
	int attached = 0;
	if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) {
		if ((*vm)->AttachCurrentThread(vm, &env, NULL) != JNI_OK) return -1;
		attached = 1;
	}

	jclass ctx_cls = (*env)->GetObjectClass(env, ctx);
	jmethodID get_cl = (*env)->GetMethodID(env, ctx_cls, "getClassLoader", "()Ljava/lang/ClassLoader;");
	jobject cl = (*env)->CallObjectMethod(env, ctx, get_cl);

	jclass cl_cls = (*env)->FindClass(env, "java/lang/ClassLoader");
	jmethodID load_cls = (*env)->GetMethodID(env, cl_cls, "loadClass", "(Ljava/lang/String;)Ljava/lang/Class;");
	jstring jcls_name = (*env)->NewStringUTF(env, "com.campushive.app.InAppWebViewManager");
	jclass mgr_cls = (jclass)(*env)->CallObjectMethod(env, cl, load_cls, jcls_name);

	int err = 0;
	if ((*env)->ExceptionCheck(env) || mgr_cls == NULL) {
		(*env)->ExceptionClear(env);
		err = -2;
	} else {
		jmethodID show_mid = (*env)->GetStaticMethodID(env, mgr_cls, "show", "(Landroid/view/View;Ljava/lang/String;IIII)V");
		jstring jurl = (*env)->NewStringUTF(env, url_str);
		(*env)->CallStaticVoidMethod(env, mgr_cls, show_mid, view, jurl, left, top, right, bottom);
		if ((*env)->ExceptionCheck(env)) {
			(*env)->ExceptionClear(env);
			err = -3;
		}
		(*env)->DeleteLocalRef(env, jurl);
		(*env)->DeleteLocalRef(env, mgr_cls);
	}

	(*env)->DeleteLocalRef(env, jcls_name);
	(*env)->DeleteLocalRef(env, cl_cls);
	(*env)->DeleteLocalRef(env, cl);
	(*env)->DeleteLocalRef(env, ctx_cls);
	if (attached) (*vm)->DetachCurrentThread(vm);
	return err;
}

static int webview_action(JavaVM *vm, jobject ctx, jobject view, const char *method_name, int returns_bool) {
	if (view == NULL) return -1;
	JNIEnv *env = NULL;
	int attached = 0;
	if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) {
		if ((*vm)->AttachCurrentThread(vm, &env, NULL) != JNI_OK) return -1;
		attached = 1;
	}

	jclass ctx_cls = (*env)->GetObjectClass(env, ctx);
	jmethodID get_cl = (*env)->GetMethodID(env, ctx_cls, "getClassLoader", "()Ljava/lang/ClassLoader;");
	jobject cl = (*env)->CallObjectMethod(env, ctx, get_cl);

	jclass cl_cls = (*env)->FindClass(env, "java/lang/ClassLoader");
	jmethodID load_cls = (*env)->GetMethodID(env, cl_cls, "loadClass", "(Ljava/lang/String;)Ljava/lang/Class;");
	jstring jcls_name = (*env)->NewStringUTF(env, "com.campushive.app.InAppWebViewManager");
	jclass mgr_cls = (jclass)(*env)->CallObjectMethod(env, cl, load_cls, jcls_name);

	int res = 0;
	if ((*env)->ExceptionCheck(env) || mgr_cls == NULL) {
		(*env)->ExceptionClear(env);
		res = -2;
	} else if (returns_bool) {
		jmethodID mid = (*env)->GetStaticMethodID(env, mgr_cls, method_name, "(Landroid/view/View;)Z");
		jboolean b = (*env)->CallStaticBooleanMethod(env, mgr_cls, mid, view);
		if ((*env)->ExceptionCheck(env)) {
			(*env)->ExceptionClear(env);
		} else if (b == JNI_TRUE) {
			res = 1;
		}
		(*env)->DeleteLocalRef(env, mgr_cls);
	} else {
		jmethodID mid = (*env)->GetStaticMethodID(env, mgr_cls, method_name, "(Landroid/view/View;)V");
		(*env)->CallStaticVoidMethod(env, mgr_cls, mid, view);
		if ((*env)->ExceptionCheck(env)) {
			(*env)->ExceptionClear(env);
		}
		(*env)->DeleteLocalRef(env, mgr_cls);
	}

	(*env)->DeleteLocalRef(env, jcls_name);
	(*env)->DeleteLocalRef(env, cl_cls);
	(*env)->DeleteLocalRef(env, cl);
	(*env)->DeleteLocalRef(env, ctx_cls);
	if (attached) (*vm)->DetachCurrentThread(vm);
	return res;
}

static const char* webview_get_header(JavaVM *vm, jobject ctx, jobject view) {
	if (view == NULL) return NULL;
	JNIEnv *env = NULL;
	int attached = 0;
	if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) {
		if ((*vm)->AttachCurrentThread(vm, &env, NULL) != JNI_OK) return NULL;
		attached = 1;
	}

	jclass ctx_cls = (*env)->GetObjectClass(env, ctx);
	jmethodID get_cl = (*env)->GetMethodID(env, ctx_cls, "getClassLoader", "()Ljava/lang/ClassLoader;");
	jobject cl = (*env)->CallObjectMethod(env, ctx, get_cl);

	jclass cl_cls = (*env)->FindClass(env, "java/lang/ClassLoader");
	jmethodID load_cls = (*env)->GetMethodID(env, cl_cls, "loadClass", "(Ljava/lang/String;)Ljava/lang/Class;");
	jstring jcls_name = (*env)->NewStringUTF(env, "com.campushive.app.InAppWebViewManager");
	jclass mgr_cls = (jclass)(*env)->CallObjectMethod(env, cl, load_cls, jcls_name);

	char *out = NULL;
	if ((*env)->ExceptionCheck(env) || mgr_cls == NULL) {
		(*env)->ExceptionClear(env);
	} else {
		jmethodID mid = (*env)->GetStaticMethodID(env, mgr_cls, "getHeader", "(Landroid/view/View;)Ljava/lang/String;");
		jstring jres = (jstring)(*env)->CallStaticObjectMethod(env, mgr_cls, mid, view);
		if ((*env)->ExceptionCheck(env)) {
			(*env)->ExceptionClear(env);
		} else if (jres != NULL) {
			const char *utf = (*env)->GetStringUTFChars(env, jres, NULL);
			if (utf != NULL) {
				out = strdup(utf);
				(*env)->ReleaseStringUTFChars(env, jres, utf);
			}
			(*env)->DeleteLocalRef(env, jres);
		}
		(*env)->DeleteLocalRef(env, mgr_cls);
	}

	(*env)->DeleteLocalRef(env, jcls_name);
	(*env)->DeleteLocalRef(env, cl_cls);
	(*env)->DeleteLocalRef(env, cl);
	(*env)->DeleteLocalRef(env, ctx_cls);
	if (attached) (*vm)->DetachCurrentThread(vm);
	return out;
}
*/
import "C"

import (
	"fmt"
	"image/color"
	"sync/atomic"
	"unsafe"

	"gioui.org/app"
)

var currentAndroidView atomic.Uintptr

// HandleWindowEvent captures the active Android GioView from AndroidViewEvent.
func HandleWindowEvent(ev any) {
	if ave, ok := ev.(app.AndroidViewEvent); ok {
		currentAndroidView.Store(ave.View)
	}
}

func argbColor(c color.NRGBA) C.jint {
	return C.jint(int32(uint32(c.A)<<24 | uint32(c.R)<<16 | uint32(c.G)<<8 | uint32(c.B)))
}

func isLightColor(c color.NRGBA) C.jboolean {
	lum := 0.299*float64(c.R) + 0.587*float64(c.G) + 0.114*float64(c.B)
	if lum > 128 {
		return C.JNI_TRUE
	}
	return C.JNI_FALSE
}

// SetSystemBars applies Android status & navigation bar colors on the UI thread.
func SetSystemBars(status, nav color.NRGBA) bool {
	viewPtr := currentAndroidView.Load()
	if viewPtr == 0 {
		return false
	}
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return false
	}
	rc := C.apply_system_bars(
		vm,
		ctx,
		(C.jobject)(unsafe.Pointer(viewPtr)),
		argbColor(status),
		argbColor(nav),
		isLightColor(status),
		isLightColor(nav),
	)
	return rc == 0
}

// OpenURL opens the given URL using an Android ACTION_VIEW Intent.
func OpenURL(rawURL string) error {
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return fmt.Errorf("android context unavailable")
	}
	curl := C.CString(rawURL)
	defer C.free(unsafe.Pointer(curl))
	rc := C.open_android_url(vm, ctx, curl)
	if rc != 0 {
		return fmt.Errorf("failed to launch Android intent (%d)", int(rc))
	}
	return nil
}

// HasEmbeddedWebView reports whether the platform supports an embedded WebView frame.
func HasEmbeddedWebView() bool {
	return true
}

// ShowEmbeddedWebView displays an embedded Android WebView at the given pixel bounds.
func ShowEmbeddedWebView(rawURL string, left, top, right, bottom int) bool {
	viewPtr := currentAndroidView.Load()
	if viewPtr == 0 {
		return false
	}
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return false
	}
	curl := C.CString(rawURL)
	defer C.free(unsafe.Pointer(curl))
	rc := C.webview_show(vm, ctx, (C.jobject)(unsafe.Pointer(viewPtr)), curl, C.jint(left), C.jint(top), C.jint(right), C.jint(bottom))
	return rc == 0
}

// HideEmbeddedWebView hides the embedded Android WebView while preserving its page state.
func HideEmbeddedWebView() {
	viewPtr := currentAndroidView.Load()
	if viewPtr == 0 {
		return
	}
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return
	}
	cmth := C.CString("hide")
	defer C.free(unsafe.Pointer(cmth))
	C.webview_action(vm, ctx, (C.jobject)(unsafe.Pointer(viewPtr)), cmth, 0)
}

// WebViewGoBack navigates back inside the embedded WebView if possible.
func WebViewGoBack() bool {
	viewPtr := currentAndroidView.Load()
	if viewPtr == 0 {
		return false
	}
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return false
	}
	cmth := C.CString("goBack")
	defer C.free(unsafe.Pointer(cmth))
	return C.webview_action(vm, ctx, (C.jobject)(unsafe.Pointer(viewPtr)), cmth, 1) == 1
}

// WebViewHeader returns the current host/title shown inside the embedded WebView.
func WebViewHeader() string {
	viewPtr := currentAndroidView.Load()
	if viewPtr == 0 {
		return ""
	}
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return ""
	}
	cstr := C.webview_get_header(vm, ctx, (C.jobject)(unsafe.Pointer(viewPtr)))
	if cstr == nil {
		return ""
	}
	defer C.free(unsafe.Pointer(cstr))
	return C.GoString(cstr)
}

// OpenInApp opens the given URL inside CampusHive's InAppBrowserActivity,
// falling back to the external browser if the in-app WebView cannot launch.
func OpenInApp(rawURL string) error {
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return fmt.Errorf("android context unavailable")
	}
	ccls := C.CString("com.campushive.app.InAppBrowserActivity")
	cmth := C.CString("open")
	curl := C.CString(rawURL)
	defer C.free(unsafe.Pointer(ccls))
	defer C.free(unsafe.Pointer(cmth))
	defer C.free(unsafe.Pointer(curl))
	if rc := C.call_java_static_ctx_str(vm, ctx, ccls, cmth, curl); rc == 0 {
		return nil
	}
	return OpenURL(rawURL)
}

// ProductionBackendURL is the deployed FastAPI backend URL for Android builds.
var ProductionBackendURL = "https://campushive-8xrs.onrender.com"

// DefaultBackendURL returns the production backend URL if configured, else emulator loopback.
func DefaultBackendURL() string {
	if ProductionBackendURL != "" {
		return ProductionBackendURL
	}
	return "http://10.0.2.2:8000"
}

// ProductionFrontendURL is the deployed web app URL for share & App Links.
var ProductionFrontendURL = "https://campushivee.vercel.app"

// DefaultFrontendURL returns the canonical web URL for sharing resources.
func DefaultFrontendURL() string {
	return ProductionFrontendURL
}

// ShareText opens the native Android share sheet with the provided text.
func ShareText(text string) error {
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return fmt.Errorf("android context unavailable")
	}
	ccls := C.CString("com.campushive.app.ShareHelper")
	cmth := C.CString("shareText")
	ctext := C.CString(text)
	defer C.free(unsafe.Pointer(ccls))
	defer C.free(unsafe.Pointer(cmth))
	defer C.free(unsafe.Pointer(ctext))
	if rc := C.call_java_static_ctx_str(vm, ctx, ccls, cmth, ctext); rc != 0 {
		return fmt.Errorf("failed to open share sheet (%d)", int(rc))
	}
	return nil
}

// ConsumePendingDeepLink returns and clears any pending App Link / deep link URI.
func ConsumePendingDeepLink() string {
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return ""
	}
	ccls := C.CString("com.campushive.app.DeepLinkBridge")
	cmth := C.CString("consumePendingUri")
	defer C.free(unsafe.Pointer(ccls))
	defer C.free(unsafe.Pointer(cmth))
	cstr := C.call_java_static_ctx_ret_str(vm, ctx, ccls, cmth)
	if cstr == nil {
		return ""
	}
	defer C.free(unsafe.Pointer(cstr))
	return C.GoString(cstr)
}

// InstallAPK launches the Android package installer directly via FileProvider
// without leaving the app.
func InstallAPK(apkPath, fallbackURL string) error {
	vm := (*C.JavaVM)(unsafe.Pointer(app.JavaVM()))
	ctx := (C.jobject)(unsafe.Pointer(app.AppContext()))
	if vm == nil || ctx == 0 {
		return fmt.Errorf("android context unavailable")
	}
	ccls := C.CString("com.campushive.app.ApkInstaller")
	cmth := C.CString("install")
	cpath := C.CString(apkPath)
	defer C.free(unsafe.Pointer(ccls))
	defer C.free(unsafe.Pointer(cmth))
	defer C.free(unsafe.Pointer(cpath))
	if rc := C.call_java_static_ctx_str(vm, ctx, ccls, cmth, cpath); rc == 0 {
		return nil
	}
	if fallbackURL != "" {
		return OpenURL(fallbackURL)
	}
	return fmt.Errorf("could not launch APK installer")
}
