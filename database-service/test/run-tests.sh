#!/bin/bash

# ePayco Test Runner Script
# This script provides easy commands to run different types of tests

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    if ! command_exists node; then
        print_error "Node.js is not installed"
        exit 1
    fi
    
    if ! command_exists npm; then
        print_error "npm is not installed"
        exit 1
    fi
    
    if [ ! -f "package.json" ]; then
        print_error "package.json not found. Please run this script from the project root"
        exit 1
    fi
    
    print_success "Prerequisites check passed"
}

# Function to install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    npm ci
    print_success "Dependencies installed"
}

# Function to setup test environment
setup_test_env() {
    print_status "Setting up test environment..."
    
    if [ ! -f ".env.test" ]; then
        print_warning ".env.test not found, creating from template..."
        cp .env.example .env.test
        print_warning "Please update .env.test with your test configuration"
    fi
    
    print_success "Test environment setup complete"
}

# Function to run unit tests
run_unit_tests() {
    print_status "Running unit tests..."
    npm run test:unit
    print_success "Unit tests completed"
}

# Function to run integration tests
run_integration_tests() {
    print_status "Running integration tests..."
    npm run test:integration
    print_success "Integration tests completed"
}

# Function to run E2E tests
run_e2e_tests() {
    print_status "Running E2E tests..."
    npm run test:e2e
    print_success "E2E tests completed"
}

# Function to run all tests
run_all_tests() {
    print_status "Running all tests..."
    npm run test:all
    print_success "All tests completed"
}

# Function to run tests with coverage
run_coverage_tests() {
    print_status "Running tests with coverage..."
    npm run test:cov
    print_success "Coverage tests completed"
}

# Function to run tests in watch mode
run_watch_tests() {
    print_status "Running tests in watch mode..."
    npm run test:watch
}

# Function to run specific test file
run_specific_test() {
    local test_file="$1"
    if [ -z "$test_file" ]; then
        print_error "Please provide a test file path"
        exit 1
    fi
    
    print_status "Running specific test: $test_file"
    npm test -- --testPathPattern="$test_file"
    print_success "Specific test completed"
}

# Function to run tests matching pattern
run_pattern_tests() {
    local pattern="$1"
    if [ -z "$pattern" ]; then
        print_error "Please provide a test pattern"
        exit 1
    fi
    
    print_status "Running tests matching pattern: $pattern"
    npm test -- --testNamePattern="$pattern"
    print_success "Pattern tests completed"
}

# Function to clean test artifacts
clean_test_artifacts() {
    print_status "Cleaning test artifacts..."
    rm -rf coverage/
    rm -rf .nyc_output/
    rm -rf test-results/
    print_success "Test artifacts cleaned"
}

# Function to show help
show_help() {
    echo "ePayco Test Runner"
    echo ""
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  unit              Run unit tests only"
    echo "  integration       Run integration tests only"
    echo "  e2e               Run E2E tests only"
    echo "  all               Run all tests"
    echo "  coverage          Run tests with coverage report"
    echo "  watch             Run tests in watch mode"
    echo "  specific FILE     Run specific test file"
    echo "  pattern PATTERN   Run tests matching pattern"
    echo "  clean             Clean test artifacts"
    echo "  setup             Setup test environment"
    echo "  help              Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 unit"
    echo "  $0 specific clientes.service.spec.ts"
    echo "  $0 pattern 'should register a new client'"
    echo "  $0 coverage"
}

# Main script logic
main() {
    check_prerequisites
    
    case "${1:-help}" in
        "unit")
            install_dependencies
            setup_test_env
            run_unit_tests
            ;;
        "integration")
            install_dependencies
            setup_test_env
            run_integration_tests
            ;;
        "e2e")
            install_dependencies
            setup_test_env
            run_e2e_tests
            ;;
        "all")
            install_dependencies
            setup_test_env
            run_all_tests
            ;;
        "coverage")
            install_dependencies
            setup_test_env
            run_coverage_tests
            ;;
        "watch")
            install_dependencies
            setup_test_env
            run_watch_tests
            ;;
        "specific")
            install_dependencies
            setup_test_env
            run_specific_test "$2"
            ;;
        "pattern")
            install_dependencies
            setup_test_env
            run_pattern_tests "$2"
            ;;
        "clean")
            clean_test_artifacts
            ;;
        "setup")
            install_dependencies
            setup_test_env
            print_success "Test environment setup complete"
            ;;
        "help"|"-h"|"--help")
            show_help
            ;;
        *)
            print_error "Unknown command: $1"
            show_help
            exit 1
            ;;
    esac
}

# Run main function with all arguments
main "$@"
