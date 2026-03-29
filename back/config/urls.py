"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
import os
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import HttpResponse
from drf_spectacular.views import SpectacularSwaggerView


def openapi_schema(_request):
    schema_path = os.path.join(settings.BASE_DIR, 'openapi.yaml')
    with open(schema_path, encoding='utf-8') as f:
        content = f.read()
    return HttpResponse(content, content_type='application/vnd.oai.openapi; charset=utf-8')


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/schema/', openapi_schema, name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/v1/', include('contents.urls')),
    path('api/v1/', include('accounts.urls')),
    path('api/v1/', include('connections.urls')),
    path('api/v1/', include('ai.urls')),
    path('api/v1/', include('voices.urls')),
    path('api/v1/', include('wallets.urls')),
    path('api/v1/', include('vaults.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)