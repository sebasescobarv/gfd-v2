FROM python:3.12-slim

# Establece el directorio de trabajo dentro del contenedor
WORKDIR /app

# Variables de entorno
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# --- Gestión de dependencias ---

# Copia solo el archivo de requerimientos para aprovechar el cache de Docker
COPY requirements.txt /app/requirements.txt

# Instala pip y las dependencias (el error se eliminó/comentó aquí)
# El comando RUN que causó el error ha sido eliminado ya que era un comentario mal formado.
RUN pip install --no-cache-dir --upgrade pip
RUN pip install --no-cache-dir -r /app/requirements.txt

# --- Copia de código de la aplicación ---

# Copia el resto del código al directorio de trabajo
COPY ./app /app/app
COPY ./alembic /app/alembic
COPY alembic.ini /app/alembic.ini

# Expone el puerto que usa la aplicación
EXPOSE 8000

# Comando para iniciar la aplicación (Asumiendo que usas un servidor como Gunicorn/Uvicorn)
# Necesitas reemplazar 'tu_comando_de_inicio' con el comando real.
# Ejemplo: CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:8000", "app.main:app"]
# O, si usas Uvicorn directamente:
# CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
# CMD ["echo", "Añade tu comando de inicio aquí"]CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
