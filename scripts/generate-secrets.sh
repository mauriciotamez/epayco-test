#!/bin/bash

set -e


mkdir -p secrets

if [ -f "secrets/mongodb_root_password.txt" ]; then
    echo "Secrets already exist. Do you want to regenerate them? (y/N)"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        echo "ℹKeeping existing secrets."
        exit 0
    fi
fi

echo "Generating MongoDB root password..."
openssl rand -base64 32 | tr -d "\n" > secrets/mongodb_root_password.txt

echo "Generating MongoDB app password..."
openssl rand -base64 32 | tr -d "\n" > secrets/mongodb_app_password.txt

echo "Email Configuration:"
echo "Please enter your email password for sending confirmation tokens."
echo "This will be stored securely and used by the application to send emails."
echo ""
while true; do
    echo -n "Enter email password (hidden): "
    read -s email_pass
    echo
    echo -n "Confirm email password (hidden): "
    read -s email_pass_confirm
    echo
    
    if [ "$email_pass" = "$email_pass_confirm" ]; then
        if [ -z "$email_pass" ]; then
            echo "Password cannot be empty. Please try again."
            continue
        fi
        echo "$email_pass" > secrets/email_password.txt
        echo "Email password saved."
        break
    else
        echo "Passwords do not match. Please try again."
    fi
done

echo "Generating JWT secret..."
openssl rand -base64 64 | tr -d "\n" > secrets/jwt_secret.txt

echo "Generating encryption key..."
openssl rand -hex 32 | tr -d "\n" > secrets/encryption_key.txt

echo "Generating MongoDB keyfile for replica set authentication..."
openssl rand -base64 756 > secrets/mongodb_keyfile

chmod 600 secrets/*.txt
chmod 600 secrets/mongodb_keyfile

cat > secrets/.gitignore << 'EOF'
*.txt
!.gitignore
EOF

required_secrets=(
    "mongodb_root_password.txt"
    "mongodb_app_password.txt"
    "email_password.txt"
    "jwt_secret.txt"
    "encryption_key.txt"
    "mongodb_keyfile"
)

all_good=true
for secret in "${required_secrets[@]}"; do
    if [ -f "secrets/$secret" ] && [ -s "secrets/$secret" ]; then
        echo "$secret - Generated"
    else
        echo "$secret - Missing or empty"
        all_good=false
    fi
done

if [ "$all_good" = true ]; then
    echo ""
    echo "All secrets generated successfully!"
    echo ""
    echo "Next steps:"
    echo "   1. Make sure Docker and Docker Compose are installed"
    echo "   2. Update the EMAIL_USER variable in your .env file"
    echo "   3. Run: docker-compose up --build"
    echo ""
    echo "Security Notes:"
    echo "   • secrets/ directory is excluded from git"
    echo "   • All secret files have restrictive permissions (600)"
    echo "   • Backup these secrets securely for production use"
    echo "   • Never share or commit these files to version control"
    echo ""
    echo "IMPORTANT:"
    echo "   Make sure to set your EMAIL_USER environment variable"
    echo "   before running docker-compose up"
    echo ""
    echo "   Example:"
    echo "   export EMAIL_USER=your-email@gmail.com"
    echo "   docker-compose up --build"
else
    echo ""
    echo "Some secrets failed to generate. Please run the script again."
    exit 1
fi
