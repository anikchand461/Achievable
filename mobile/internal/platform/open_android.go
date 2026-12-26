//go:build android

package platform

/*
#include <jni.h>
#include <stdlib.h>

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
*/
import "C"

import (
	"fmt"
	"unsafe"

	"gioui.org/app"
)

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

// ProductionBackendURL is the deployed FastAPI backend URL for Android builds.
var ProductionBackendURL = "https://campushive-8xrs.onrender.com"

// DefaultBackendURL returns the production backend URL if configured, else emulator loopback.
func DefaultBackendURL() string {
	if ProductionBackendURL != "" {
		return ProductionBackendURL
	}
	return "http://10.0.2.2:8000"
}

// InstallAPK launches the Android package installer for the downloaded APK,
// falling back to opening the release download URL in the system browser if
// scoped storage / FileProvider restrictions apply.
func InstallAPK(apkPath, fallbackURL string) error {
	if err := OpenURL("file://" + apkPath); err == nil {
		return nil
	}
	if fallbackURL != "" {
		return OpenURL(fallbackURL)
	}
	return fmt.Errorf("could not launch APK installer")
}
