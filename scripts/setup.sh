#!/bin/bash

set -e

echo "ePayco Virtual Wallet System - Setup Script"
echo "=============================================="
echo ""

if ! command -v docker &> /dev/null; then
    echo "ERROR: Docker is not installed. Please install Docker first."
    echo "   Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "ERROR: Docker Compose is not installed. Please install Docker Compose first."
    echo "   Visit: https://docs.docker.com/compose/install/"
    exit 1
fi

echo "SUCCESS: Docker and Docker Compose are installed"

if [ ! -f "docker-compose.yml" ]; then
    echo "ERROR: Please run this script from the project root directory (where docker-compose.yml is located)"
    exit 1
fi

echo ""
echo "Checking Docker secrets..."
if [ ! -d "secrets" ] || [ ! -f "secrets/mongodb_root_password.txt" ]; then
    echo "Secrets not found. Running secrets generation..."
    ./scripts/generate-secrets.sh
else
    echo "SUCCESS: Secrets already exist"
fi

echo ""
echo "Checking environment configuration..."
if [ ! -f ".env" ]; then
    if [ -f "env.example" ]; then
        cp env.example .env
        echo "Created .env file from template"
    else
        echo "ERROR: env.example file not found"
        exit 1
    fi
fi

if ! grep -q "^EMAIL_USER=" .env || grep -q "^EMAIL_USER=your-email@gmail.com" .env; then
    echo ""
    echo "WARNING: EMAIL_USER is not configured in .env file"
    echo "Please edit the .env file and set your email address:"
    echo "   EMAIL_USER=your-email@gmail.com"
    echo ""
    echo "This email will be used to send confirmation tokens."
    echo "Make sure to use the same email password you provided during secrets generation."
    echo ""
    read -p "Press Enter after configuring EMAIL_USER in .env file..."
fi

source .env
if [ -z "$EMAIL_USER" ] || [ "$EMAIL_USER" = "your-email@gmail.com" ]; then
    echo "ERROR: EMAIL_USER is still not properly configured in .env file"
    exit 1
fi

echo "SUCCESS: EMAIL_USER configured: $EMAIL_USER"

echo ""
echo "Building and starting services..."
echo "This may take a few minutes on first run..."

docker-compose pull

docker-compose up --build -d

echo ""
echo "Waiting for services to be ready..."
sleep 10

echo ""
echo "Waiting for MongoDB healthcheck to initialize replica set..."
echo "   The healthcheck automatically initializes the replica set"

MAX_HEALTH_WAIT=120
HEALTH_WAIT=0

while [ $HEALTH_WAIT -lt $MAX_HEALTH_WAIT ]; do
  HEALTH_STATUS=$(docker inspect epayco-mongodb --format='{{.State.Health.Status}}' 2>/dev/null || echo "unknown")
  
  if [ "$HEALTH_STATUS" = "healthy" ]; then
    echo "SUCCESS: MongoDB is healthy - replica set initialized successfully"
    break
  elif [ "$HEALTH_STATUS" = "unhealthy" ]; then
    echo "ERROR: MongoDB healthcheck failed"
    echo "   Check MongoDB logs: docker-compose logs epayco-database"
    exit 1
  else
    echo "   Health status: $HEALTH_STATUS (waiting...)"
  fi
  
  HEALTH_WAIT=$((HEALTH_WAIT + 10))
  sleep 10
done

if [ $HEALTH_WAIT -ge $MAX_HEALTH_WAIT ]; then
  echo "ERROR: MongoDB healthcheck timeout after $MAX_HEALTH_WAIT seconds"
  echo "   Check MongoDB logs: docker-compose logs epayco-database"
  exit 1
fi

echo ""
echo "Restarting database API service to connect to replica set..."
docker-compose restart epayco-database-api
sleep 15

echo ""
echo "Waiting for all services to start..."
sleep 30

echo ""
echo "Checking service health..."

ROOT_PASSWORD=$(docker exec epayco-mongodb cat /run/secrets/mongodb_root_password 2>/dev/null | tr -d '\n\r' | sed 's/%$//')
if [ -n "$ROOT_PASSWORD" ]; then
  if docker exec epayco-mongodb mongosh -u epayco_admin -p "$ROOT_PASSWORD" --authenticationDatabase admin --eval "db.adminCommand('ping')" >/dev/null 2>&1; then
      echo "SUCCESS: MongoDB is healthy"
  else
      echo "WARNING: MongoDB is not responding yet, may need more time"
  fi
else
  echo "WARNING: Could not check MongoDB health (password issue)"
fi

if curl -f http://localhost:3000/health >/dev/null 2>&1; then
    echo "SUCCESS: Database API is healthy"
else
    echo "WARNING: Database API is not responding yet, may need more time"
fi

echo ""
echo "Setup completed!"
echo ""
echo "Service URLs:"
echo "   Database API:     http://localhost:3000"
echo "   Client-facing API:     http://localhost:3001"
echo "   Frontend:        http://localhost:3002"
echo "   API Documentation: http://localhost:3001/api/docs"
echo "   Health Check:     http://localhost:3000/health"
echo "   MongoDB:          localhost:27017"
echo ""

echo "Monitoring Setup"
echo "================="
echo ""
echo "Would you like to also start the simple monitoring stack?"
echo "This includes Prometheus and Grafana for system monitoring."
echo ""
read -p "Start monitoring? (y/N): " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "Starting simple monitoring stack..."
    echo "This may take a few minutes..."
    
    if [ -f "docker-compose.simple-monitoring.yml" ]; then
        docker-compose -f docker-compose.simple-monitoring.yml up -d
        
        echo ""
        echo "Waiting for monitoring services to start..."
        sleep 30
        
        echo ""
        echo "SUCCESS: Monitoring stack started!"
        echo ""
        echo "Monitoring URLs:"
        echo "   Prometheus:     http://localhost:9090"
        echo "   Grafana:        http://localhost:3003"
        echo "   Default Grafana login: admin / epayco123"
        echo ""
        echo "Grafana Dashboards:"
        echo "   - ePayco Overview: http://localhost:3003/d/epayco-overview"
        echo "   - Simple Overview: http://localhost:3003/d/epayco-simple"
        echo ""
    else
        echo "ERROR: docker-compose.simple-monitoring.yml not found"
        echo "   Monitoring setup skipped"
    fi
else
    echo "   Monitoring setup skipped"
fi


echo ""
echo "Next Steps:"
echo "   1. Visit http://localhost:3000/api/docs to explore the API"
echo "   2. Test the endpoints using the examples in database-service/README.md"
echo "   3. Check logs with: docker-compose logs -f"
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "   4. Visit http://localhost:3003 for Grafana monitoring"
    echo "   5. Visit http://localhost:9090 for Prometheus metrics"
fi
echo ""
echo "Useful Commands:"
echo "   docker-compose logs -f                 # View all logs"
echo "   docker-compose logs -f epayco-database-api  # View API logs"
echo "   docker-compose ps                      # Check service status"
echo "   docker-compose down                    # Stop all services"
echo "   docker-compose down -v                 # Stop and remove volumes"
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "   docker-compose -f docker-compose.simple-monitoring.yml down  # Stop monitoring"
fi
echo ""
echo "Troubleshooting:"
echo "   If services are not responding, wait a bit longer or check:"
echo "   docker-compose logs epayco-database-api"
echo "   docker-compose logs epayco-database"
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "   docker-compose -f docker-compose.simple-monitoring.yml logs  # Check monitoring logs"
fi
echo ""
